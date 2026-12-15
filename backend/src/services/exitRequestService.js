import ExitRequest from "../models/ExitRequest.js";
import Refugee from "../models/Refugee.js";
import Camp from "../models/Camp.js";
import Ticket from "../models/Ticket.js";
import User, { USER_ROLES } from "../models/User.js";

// Obtenir la date actuelle au Burundi
const getBurundiToday = () => {

    const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Africa/Bujumbura",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(new Date());

    const year = parts.find(p => p.type === "year").value;
    const month = parts.find(p => p.type === "month").value;
    const day = parts.find(p => p.type === "day").value;

    return `${year}-${month}-${day}`;
};

//Service pour Créer une demande de sortie
export const createExitRequestService = async (requestData) => {

    //1.  Vérifier les dates de la demande
    const { departureDate, returnDate } = requestData;

    // Vérifier le format des dates
    const isValidDate = (date) => {
        if (
            typeof date !== "string" ||
            !/^\d{4}-\d{2}-\d{2}$/.test(date)
        ) {
            return false;
        }

        const parsedDate = new Date(`${date}T00:00:00.000Z`);

        return !Number.isNaN(parsedDate.getTime()) &&
            parsedDate.toISOString().slice(0, 10) === date;
    };

    if (!isValidDate(departureDate) || !isValidDate(returnDate)) {
        throw new Error("Les dates doivent être valides et au format YYYY-MM-DD.");
    }

    // Vérifier que le départ n'est pas dans le passé
    const today = getBurundiToday();

    if (departureDate < today) {
        throw new Error(
            "La date de départ ne peut pas être antérieure à aujourd'hui."
        );
    }

    // Vérifier que le retour est après le départ
    if (returnDate <= departureDate) {
        throw new Error(
            "La date de retour doit être après la date de départ."
        );
    }


    // 2. Vérifier que le réfugié existe
    const existingRefugee = await Refugee.findById(
        requestData.refugee
    );

    if (!existingRefugee) {
        throw new Error("Réfugié introuvable.");
    }

    // 3. Vérifier que le dossier du réfugié est actif
    if (!existingRefugee.isActive) {
        throw new Error("Ce dossier de réfugié est désactivé.");
    }

    // 4. Vérifier si le réfugié possède déjà une demande en cours
    const existingRequest = await ExitRequest.findOne({
        refugee: existingRefugee._id,
        status: {
            $in: ["PENDING", "UNDER_REVIEW"]
        }
    });

    if (existingRequest) {
        throw new Error(
            "Vous avez déjà une demande de sortie en cours de traitement."
        );
    }

    // Vérifier les anciennes demandes approuvées
    const approvedRequests = await ExitRequest.find({
        refugee: existingRefugee._id,
        status: "APPROVED"
    });

    // Examiner les billets associés aux demandes approuvées
    for (const request of approvedRequests) {

        const existingTicket = await Ticket.findOne({
            exitRequest: request._id
        });

        // Aucun billet n'a encore été délivré
        if (!existingTicket) {
            throw new Error(
                "Votre demande précédente est approuvée, mais le billet n'a pas encore été délivré."
            );
        }

        // Le billet a été révoqué
        if (existingTicket.status === "REVOKED") {
            throw new Error(
                "Votre billet précédent a été révoqué. Une autorisation administrative est nécessaire."
            );
        }

        // Vérifier la date réelle d'expiration
        if (existingTicket.expiresAt > new Date()) {                //new Date() permet d'obtenir la date et l'heure actuelles de l'ordinateur qui exécute le serveur Node.js
            throw new Error(
                "Vous possédez déjà un billet de sortie encore valide."
            );
        }
    }

    // 3. Vérifier que le camp existe
    const existingCamp = await Camp.findById(
        existingRefugee.camp
    );

    if (!existingCamp) {
        throw new Error("Le camp du réfugié est introuvable.");
    }

    // 4. Vérifier que le camp est actif
    if (!existingCamp.isActive) {
        throw new Error("Le camp du réfugié est désactivé.");
    }

    // 5. Préparer les données de la demande
    const newRequestData = {
        refugee: existingRefugee._id,
        camp: existingRefugee.camp,
        reason: requestData.reason,
        destination: requestData.destination,
        departureDate: requestData.departureDate,
        returnDate: requestData.returnDate
    };

    // 6. Créer la demande
    const newExitRequest = await ExitRequest.create(
        newRequestData
    );

    return newExitRequest;
};

// Service pour approuver une demande de sortie
export const approveExitRequestService = async (requestId, adminId) => {

    // 1. Vérifier que l'administrateur existe
    const admin = await User.findById(adminId);

    if (!admin) {
        throw new Error("Administrateur introuvable.");
    }

    // 2. Vérifier que le compte de l'administrateur est actif
    if (!admin.isActive) {
        throw new Error("Ce compte administrateur est désactivé.");
    }

    // 3. Vérifier le rôle de l'administrateur
    const authorizedRoles = [
        USER_ROLES.SUPER_ADMIN,
        USER_ROLES.CAMP_ADMIN
    ];

    if (!authorizedRoles.includes(admin.role)) {      //verifier si le role appartient a notre liste des roles autorises.
        throw new Error(
            "Vous n'avez pas l'autorisation d'approuver cette demande."
        );
    }

    // 4. Vérifier que la demande existe
    const existingRequest = await ExitRequest.findById(requestId);

    if (!existingRequest) {
        throw new Error("Demande de sortie introuvable.");
    }

    // Vérifier que l'administrateur est affecté au camp concerné
    if (
        admin.role === USER_ROLES.CAMP_ADMIN &&
        !admin.assignedCamps.some(
            campId => campId.toString() === existingRequest.camp.toString()
        )
    ) {
        throw new Error(
            "Vous n'êtes pas autorisé à traiter les demandes de ce camp."
        );
    }

    // 5. Vérifier le statut actuel de la demande
    const allowedStatuses = ["PENDING", "UNDER_REVIEW"];

    if (!allowedStatuses.includes(existingRequest.status)) {
        throw new Error(
            "Cette demande ne peut pas être approuvée avec son statut actuel."
        );
    }

    // 6. Mettre à jour la demande
    const approvedRequest = await ExitRequest.findOneAndUpdate(       //recherche une demande et la modifie
        {
            _id: requestId,                                           //MongoDB ne modifiera la demande que si son identifiant correspond,
            status: { $in: allowedStatuses }                          //son status est encore PENDING ou UNDER_REVIEW
        },
        {
            $set: {
                status: "APPROVED",
                reviewedBy: admin._id,
                reviewedAt: new Date(),
                rejectionReason: null
            }
        },
        {
            new: true,
            runValidators: true
        }
    );

    if (!approvedRequest) {
        throw new Error(
            "La demande a déjà été traitée par un autre administrateur."
        );
    }

    // 7. Retourner la demande approuvée
    return approvedRequest;
};

// Service pour rejeter une demande de sortie
export const rejectExitRequestService = async (requestId, adminId, rejectionReason) => {

    // 1. Vérifier que l'administrateur existe
    const admin = await User.findById(adminId);

    if (!admin) {
        throw new Error("Administrateur introuvable.");
    }

    // 2. Vérifier que le compte de l'administrateur est actif
    if (!admin.isActive) {
        throw new Error("Ce compte administrateur est désactivé.");
    }

    // 3. Vérifier le rôle de l'administrateur
    const authorizedRoles = [
        USER_ROLES.SUPER_ADMIN,
        USER_ROLES.CAMP_ADMIN
    ];

    if (!authorizedRoles.includes(admin.role)) {
        throw new Error(
            "Vous n'avez pas l'autorisation de rejeter cette demande."
        );
    }

    // 4. Vérifier que le motif de rejet est fourni
    if (
        typeof rejectionReason !== "string" ||
        rejectionReason.trim().length < 5
    ) {
        throw new Error(
            "Le motif du rejet doit contenir au moins 5 caractères."
        );
    }

    if (rejectionReason.trim().length > 500) {
        throw new Error(
            "Le motif du rejet ne peut pas dépasser 500 caractères."
        );
    }

    // 5. Vérifier que la demande existe
    const existingRequest = await ExitRequest.findById(requestId);

    if (!existingRequest) {
        throw new Error("Demande de sortie introuvable.");
    }

    // 6. Vérifier que l'administrateur est affecté au camp concerné
    if (
        admin.role === USER_ROLES.CAMP_ADMIN &&
        !admin.assignedCamps.some(
            campId => campId.toString() === existingRequest.camp.toString()
        )
    ) {
        throw new Error(
            "Vous n'êtes pas autorisé à traiter les demandes de ce camp."
        );
    }

    // 7. Vérifier le statut actuel de la demande
    const allowedStatuses = ["PENDING", "UNDER_REVIEW"];

    if (!allowedStatuses.includes(existingRequest.status)) {
        throw new Error(
            "Cette demande ne peut pas être rejetée avec son statut actuel."
        );
    }

    // 8. Rejeter la demande
    const rejectedRequest = await ExitRequest.findOneAndUpdate(
        {
            _id: requestId,
            status: { $in: allowedStatuses }
        },
        {
            $set: {
                status: "REJECTED",
                reviewedBy: admin._id,
                reviewedAt: new Date(),
                rejectionReason: rejectionReason.trim()
            }
        },
        {
            new: true,
            runValidators: true
        }
    );

    if (!rejectedRequest) {
        throw new Error(
            "La demande a déjà été traitée par un autre administrateur."
        );
    }

    // 9. Retourner la demande rejetée
    return rejectedRequest;
};

// Service pour récupérer toutes les demandes de sortie
export const getAllExitRequestsService = async (adminId) => {

    // 1. Vérifier que l'administrateur existe
    const admin = await User.findById(adminId);

    if (!admin) {
        throw new Error("Administrateur introuvable.");
    }

    // 2. Vérifier que le compte est actif
    if (!admin.isActive) {
        throw new Error("Ce compte administrateur est désactivé.");
    }

    // 3. Vérifier le rôle de l'administrateur
    const authorizedRoles = [
        USER_ROLES.SUPER_ADMIN,
        USER_ROLES.CAMP_ADMIN
    ];

    if (!authorizedRoles.includes(admin.role)) {
        throw new Error(
            "Vous n'avez pas l'autorisation de consulter ces demandes."
        );
    }

    // 4. Préparer les critères de recherche
    let filter = {};             //Un filtre vide signifie que MongoDB recuperer toutes les demandes

    // Un administrateur de camp consulte uniquement les demandes de ses camps
    if (admin.role === USER_ROLES.CAMP_ADMIN) {
        filter.camp = {
            $in: admin.assignedCamps
        };
    }

    // 5. Récupérer les demandes depuis MongoDB
    const requests = await ExitRequest.find(filter)
        .populate("refugee", "officialId fullName")
        .populate("camp", "name code province commune")
        .populate("reviewedBy", "fullName email role")
        .sort({ createdAt: -1 });                        //Les demandes les plus recentes apparaissent en premier.

    // 6. Retourner les demandes
    return requests;
};

// Service pour récupérer une demande précise
export const getExitRequestByIdService = async (requestId, adminId) => {

    // 1. Vérifier que l'administrateur existe
    const admin = await User.findById(adminId);

    if (!admin) {
        throw new Error("Administrateur introuvable.");
    }

    // 2. Vérifier que le compte est actif
    if (!admin.isActive) {
        throw new Error("Ce compte administrateur est désactivé.");
    }

    // 3. Vérifier le rôle de l'administrateur
    const authorizedRoles = [
        USER_ROLES.SUPER_ADMIN,
        USER_ROLES.CAMP_ADMIN
    ];

    if (!authorizedRoles.includes(admin.role)) {
        throw new Error(
            "Vous n'avez pas l'autorisation de consulter cette demande."
        );
    }

    // 4. Rechercher la demande
    const existingRequest = await ExitRequest.findById(requestId)
        .populate("refugee", "officialId fullName")
        .populate("camp", "name code province commune")
        .populate("reviewedBy", "fullName email role");

    if (!existingRequest) {
        throw new Error("Demande de sortie introuvable.");
    }

    // 5. Vérifier l'affectation au camp
    if (
        admin.role === USER_ROLES.CAMP_ADMIN &&
        !admin.assignedCamps.some(
            campId => campId.toString() === existingRequest.camp._id.toString()
        )
    ) {
        throw new Error(
            "Vous n'êtes pas autorisé à consulter les demandes de ce camp."
        );
    }

    // 6. Retourner la demande
    return existingRequest;
};

// Service pour récupérer les demandes selon leur statut
export const getExitRequestsByStatusService = async (status, adminId) => {

    // 1. Vérifier que le statut est valide
    const allowedStatuses = [
        "PENDING",
        "UNDER_REVIEW",
        "APPROVED",
        "REJECTED",
        "CANCELLED"
    ];

    if (!allowedStatuses.includes(status)) {
        throw new Error("Le statut demandé est invalide.");
    }

    // 2. Vérifier que l'administrateur existe
    const admin = await User.findById(adminId);

    if (!admin) {
        throw new Error("Administrateur introuvable.");
    }

    // 3. Vérifier que le compte est actif
    if (!admin.isActive) {
        throw new Error("Ce compte administrateur est désactivé.");
    }

    // 4. Vérifier le rôle de l'administrateur
    const authorizedRoles = [
        USER_ROLES.SUPER_ADMIN,
        USER_ROLES.CAMP_ADMIN
    ];

    if (!authorizedRoles.includes(admin.role)) {
        throw new Error(
            "Vous n'avez pas l'autorisation de consulter ces demandes."
        );
    }

    // 5. Préparer les critères de recherche
    let filter = {                          //Elle indique a MongoDB de rechercher uniquement les demandes correspondant au statut recu.
        status: status                      //Exemple: status="PENDING"    MongoDB recherchera uniquement les demandes en attente.
    };

    // Un administrateur de camp consulte uniquement ses camps
    if (admin.role === USER_ROLES.CAMP_ADMIN) {
        filter.camp = {
            $in: admin.assignedCamps
        };
    }

    // 6. Récupérer les demandes
    const requests = await ExitRequest.find(filter)
        .populate("refugee", "officialId fullName")
        .populate("camp", "name code province commune")
        .populate("reviewedBy", "fullName email role")
        .sort({ createdAt: -1 });

    // 7. Retourner les résultats
    return requests;
};

// Service pour récupérer les demandes d'un camp précis
export const getExitRequestsByCampService = async (campId, adminId) => {

    // 1. Vérifier que l'administrateur existe
    const admin = await User.findById(adminId);

    if (!admin) {
        throw new Error("Administrateur introuvable.");
    }

    // 2. Vérifier que le compte est actif
    if (!admin.isActive) {
        throw new Error("Ce compte administrateur est désactivé.");
    }

    // 3. Vérifier le rôle de l'administrateur
    const authorizedRoles = [
        USER_ROLES.SUPER_ADMIN,
        USER_ROLES.CAMP_ADMIN
    ];

    if (!authorizedRoles.includes(admin.role)) {
        throw new Error(
            "Vous n'avez pas l'autorisation de consulter ces demandes."
        );
    }

    // 4. Vérifier que le camp existe
    const existingCamp = await Camp.findById(campId);

    if (!existingCamp) {
        throw new Error("Camp introuvable.");
    }

    // 5. Vérifier l'affectation de l'administrateur au camp
    if (
        admin.role === USER_ROLES.CAMP_ADMIN &&
        !admin.assignedCamps.some(                                              //.some() vérifie si au moins un élément d’un tableau satisfait une condition. Il renvoie true dès qu’il en trouve un, sinon false.
            assignedCampId =>
                assignedCampId.toString() === campId.toString()                 //il vérifie s’il existe un assignedCampId égal à campId
        )
    ) {
        throw new Error(
            "Vous n'êtes pas autorisé à consulter les demandes de ce camp."
        );
    }

    // 6. Rechercher les demandes du camp
    const requests = await ExitRequest.find({
        camp: campId                                             //Elle demande a MongoDB de recuperer uniquement les demandes dont les champs camp correspond a l'identifiant fourni.
    })
        .populate("refugee", "officialId fullName")
        .populate("camp", "name code province commune")
        .populate("reviewedBy", "fullName email role")
        .sort({ createdAt: -1 });

    // 7. Retourner les résultats
    return requests;
};