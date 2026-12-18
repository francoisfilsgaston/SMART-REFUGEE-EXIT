import express from "express";
import { login } from "../controllers/authController.js";
import { authenticate } from "../middlewares/authMiddleware.js";
import { authorize } from "../middlewares/authorize.js";

const router = express.Router();

// Route de connexion
router.post("/login", login);


// Route temporaire de test de l'authentification
router.get("/test", authenticate, (req, res) => {
    res.status(200).json({
        success: true,
        message: "Authentification réussie.",
        user: {
            id: req.user._id,
            fullName: req.user.fullName,
            email: req.user.email,
            role: req.user.role
        }
    });
});


// Route temporaire de test des autorisations
router.get(
    "/test-admin",
    authenticate,
    authorize("SUPER_ADMIN"),
    (req, res) => {
        res.status(200).json({
            success: true,
            message: "Accès autorisé au SUPER_ADMIN.",
            user: {
                fullName: req.user.fullName,
                role: req.user.role
            }
        });
    }
);



export default router;