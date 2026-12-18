import { randomBytes, createHash } from "node:crypto";      //randomBytes: Générer un jeton aléatoire sécurisé.    createHash: Calculer l'empreinte du jeton.
import QRCode from "qrcode";

import Ticket, { TICKET_STATUS } from "../models/Ticket.js";
import ExitRequest from "../models/ExitRequest.js";
import User, { USER_ROLES } from "../models/User.js";

import { generateTicketPdf } from "../utils/generateTicketPdf.js";
import Refugee from "../models/Refugee.js";
import Camp from "../models/Camp.js";

import { createTicketRevocationLogService, createTicketVerificationLogService } from "./auditLogService.js";

// Obtenir la date actuelle au Burundi    :Notre application doit respecter le calendrier du Burundi, même si le serveur est hébergé dans un autre pays.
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

// Convertir une date MongoDB en date calendrier du Burundi   :   Cette fonction nous permettra de comparer les dates sans nous tromper à cause des heures ou des fuseaux horaires
const toBurundiDate = (date) => {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: "Africa/Bujumbura",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).format(new Date(date));
};

// Service pour créer un billet de sortie
export const createTicketService = async (requestId, admin) => {

    // 1. Vérifier le rôle de l'administrateur
    const authorizedRoles = [
        USER_ROLES.SUPER_ADMIN,
        USER_ROLES.CAMP_ADMIN
    ];

    if (!authorizedRoles.includes(admin.role)) {
        throw new Error(
            "Vous n'avez pas l'autorisation de délivrer un billet."
        );
    }

    // 2. Vérifier que la demande existe
    const existingRequest = await ExitRequest.findById(requestId);

    if (!existingRequest) {
        throw new Error("Demande de sortie introuvable.");
    }

    // 3. Vérifier l'affectation au camp
    if (
        admin.role === USER_ROLES.CAMP_ADMIN &&
        !admin.assignedCamps.some(
            campId =>
                campId.toString() === existingRequest.camp.toString()
        )
    ) {
        throw new Error(
            "Vous n'êtes pas autorisé à délivrer un billet pour ce camp."
        );
    }

    // 4. Vérifier que la demande est approuvée
    if (existingRequest.status !== "APPROVED") {
        throw new Error(
            "Seules les demandes approuvées peuvent recevoir un billet."
        );
    }

    // 5. Vérifier les dates
    const today = getBurundiToday();

    const departureDate = toBurundiDate(
        existingRequest.departureDate
    );

    const returnDate = toBurundiDate(
        existingRequest.returnDate
    );

    // Le départ ne peut pas être dans le passé
    if (departureDate < today) {
        throw new Error(
            "La date de départ est déjà passée. Une nouvelle validation administrative est nécessaire."
        );
    }

    // Le retour doit être après la date de délivrance
    if (returnDate <= today) {
        throw new Error(
            "La date de retour doit être postérieure à la date de délivrance du billet."
        );
    }

    // 6. Vérifier qu'un billet n'existe pas déjà
    const existingTicket = await Ticket.findOne({
        exitRequest: requestId
    });

    if (existingTicket) {
        throw new Error(
            "Un billet existe déjà pour cette demande."
        );
    }

    // 7. Générer un jeton sécurisé
    const qrToken = randomBytes(32).toString("hex");            //Cette instruction génère une valeur aléatoire difficile à deviner

    const qrTokenHash = createHash("sha256")                   //Nous enregistrons uniquement l'empreinte dans MongoDB.  Pour éviter de stocker directement le jeton secret utilisé pour vérifier le billet.  Le jeton original sera utilisé pour construire le QR code.
        .update(qrToken)
        .digest("hex");

    // Générer l'image du QR code à partir du jeton
    const qrImage = await QRCode.toDataURL(qrToken);      //toDataURL(): transforme le jeton en image QR au format Data URL.

    // 8. Générer un numéro unique
    const ticketNumber =
        `SRE-${Date.now()}-${randomBytes(3).toString("hex").toUpperCase()}`;

    // 9. Préparer les dates de validité
    const [depYear, depMonth, depDay] = departureDate
        .split("-")
        .map(Number);

    const [retYear, retMonth, retDay] = returnDate
        .split("-")
        .map(Number);

    // Début de validité : minuit au Burundi
    const validFrom = new Date(
        Date.UTC(depYear, depMonth - 1, depDay, -2, 0, 0, 0)
    );

    // Expiration : fin de la journée de retour au Burundi
    const expiresAt = new Date(
        Date.UTC(retYear, retMonth - 1, retDay, 21, 59, 59, 999)
    );

    // 10. Créer le billet dans MongoDB
    const newTicket = await Ticket.create({
        exitRequest: requestId,
        ticketNumber,
        qrTokenHash,
        issuedBy: admin._id,
        validFrom,
        expiresAt,
        status: "ACTIVE"
    });

    // Récupérer les informations du réfugié
    const refugee = await Refugee.findById(
        existingRequest.refugee
    );

    if (!refugee) {
        throw new Error("Réfugié introuvable.");
    }

    // Récupérer les informations du camp
    const camp = await Camp.findById(
        existingRequest.camp
    );

    if (!camp) {
        throw new Error("Camp introuvable.");
    }

    // Générer le document PDF du billet
    const pdfDocument = generateTicketPdf(
        newTicket,
        refugee,
        existingRequest,
        camp,
        qrImage
    );

    // 11. Préparer les informations du billet sans exposer son empreinte
    const ticketData = newTicket.toObject();

    delete ticketData.qrTokenHash;  //qrTokenHash: son empreinte SHA-256, conservée dans MongoDB pour vérifier le QR code

    // 12. Retourner le billet et le jeton destiné au QR code
    return {
        ticket: ticketData,   //Informations du billet
        // qrToken,           //qrToken: Le jeton original qui servira a generer le QR code, commenter car notre qrImage contient deja qrToken
        qrImage,             //Image du QR code générée
        pdfDocument          //	Document PDF généré par PDFKit
    };
};

// Service pour vérifier un billet avec son QR code
export const verifyTicketService = async (qrToken, agentId, ipAddress = null) => {
    //  ---------------------------------------------------------------   
    // Fonction interne pour enregistrer chaque vérification
    const logVerification = async (ticketId, status) => {
        await createTicketVerificationLogService(
            ticketId,
            agentId,
            ipAddress,
            status
        );
    };
    //  -------------------------------------------------------------------   

    // 1. Vérifier le format du jeton
    if (typeof qrToken !== "string" || !/^[a-f0-9]{64}$/i.test(qrToken)) {
        await logVerification(null, "INVALID");
        return {
            valid: false,
            status: "INVALID",
            message: "QR code invalide."
        };
    }

    // 2. Calculer l'empreinte du jeton reçu
    const tokenHash = createHash("sha256")
        .update(qrToken)
        .digest("hex");

    // 3. Rechercher le billet correspondant
    const ticket = await Ticket.findOne({
        qrTokenHash: tokenHash
    }).select("+qrTokenHash").populate({
        path: "exitRequest",
        populate: [
            {
                path: "refugee",
                select: "fullName officialId"
            },
            {
                path: "camp",
                select: "name code"
            }
        ]
    });

    // 4. Vérifier si le billet existe
    if (!ticket) {
        await logVerification(null, "INVALID");
        return {
            valid: false,
            status: "INVALID",
            message: "Ce billet n'existe pas ou son QR code est invalide."
        };
    }

    // 5. Vérifier si les informations liées au billet existent
    if (!ticket.exitRequest || !ticket.exitRequest.refugee) {
        throw new Error(
            "Impossible de retrouver les informations du propriétaire du billet."
        );
    }

    // 6. Vérifier si le billet a été révoqué
    if (ticket.status === "REVOKED") {
        await logVerification(ticket._id, "REVOKED");
        return {
            valid: false,
            status: "REVOKED",
            message: "Ce billet a été révoqué."
        };
    }

    // 7. Récupérer la date actuelle
    const now = new Date();

    // 8. Vérifier la date de début de validité
    if (now < ticket.validFrom) {
        await logVerification(ticket._id, "NOT_YET_VALID");
        return {
            valid: false,
            status: "NOT_YET_VALID",
            message: "Ce billet n'est pas encore valide."
        };
    }

    // 9. Vérifier la date d'expiration
    if (ticket.status === "EXPIRED" || now > ticket.expiresAt) {
        await logVerification(ticket._id, "EXPIRED");
        return {
            valid: false,
            status: "EXPIRED",
            message: "Ce billet a expiré."
        };
    }

    // 10. Retourner les informations du billet
    await logVerification(ticket._id, "VALID");
    return {
        valid: true,
        status: "VALID",
        message: "Billet authentique et valide. Vérifiez l'identité du porteur.",
        ticket: {
            ticketNumber: ticket.ticketNumber,
            status: ticket.status,
            validFrom: ticket.validFrom,
            expiresAt: ticket.expiresAt
        },
        refugee: {
            fullName: ticket.exitRequest.refugee.fullName,
            officialId: ticket.exitRequest.refugee.officialId
        },
        camp: ticket.exitRequest.camp
            ? {
                name: ticket.exitRequest.camp.name,
                code: ticket.exitRequest.camp.code
            }
            : null
    };
};

// Service pour révoquer un billet
export const revokeTicketService = async (ticketId, admin, revocationReason, ipAddress = null) => {

    // 1. Vérifier le rôle de l'administrateur
    if (
        ![
            USER_ROLES.SUPER_ADMIN,
            USER_ROLES.CAMP_ADMIN
        ].includes(admin.role)
    ) {
        throw new Error("Vous n'êtes pas autorisé à révoquer ce billet.");
    }

    // 2. Vérifier le motif de révocation
    if (
        typeof revocationReason !== "string" ||
        revocationReason.trim().length < 5 ||
        revocationReason.trim().length > 500
    ) {
        throw new Error(
            "Le motif de révocation doit contenir entre 5 et 500 caractères."
        );
    }

    // 3. Rechercher le billet et sa demande de sortie
    const ticket = await Ticket.findById(ticketId)
        .populate("exitRequest");

    if (!ticket) {
        throw new Error("Billet introuvable.");
    }

    // 4. Vérifier le camp de l'administrateur
    if (admin.role === USER_ROLES.CAMP_ADMIN) {

        const assignedCampIds = admin.assignedCamps.map(
            campId => campId.toString()
        );

        const ticketCampId = ticket.exitRequest.camp.toString();

        if (!assignedCampIds.includes(ticketCampId)) {
            throw new Error(
                "Vous n'êtes pas autorisé à révoquer un billet de ce camp."
            );
        }
    }

    // 5. Vérifier que le billet est encore actif et non expiré
    if (
        ticket.status !== TICKET_STATUS.ACTIVE ||
        ticket.expiresAt <= new Date()
    ) {
        throw new Error(
            "Seul un billet actif et non expiré peut être révoqué."
        );
    }

    // 6. Révoquer le billet
    ticket.status = TICKET_STATUS.REVOKED;
    ticket.revokedAt = new Date();
    ticket.revocationReason = revocationReason.trim();

    await ticket.save();

    // 7. Enregistrer la révocation dans AuditLog
    await createTicketRevocationLogService(
        ticket._id,
        admin._id,
        revocationReason.trim(),
        ipAddress
    );

    // 8. Retourner les informations du billet révoqué
    return {
        ticketNumber: ticket.ticketNumber,
        status: ticket.status,
        revokedAt: ticket.revokedAt,
        revocationReason: ticket.revocationReason
    };
};