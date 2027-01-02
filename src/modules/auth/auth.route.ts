import { Router } from "express";
import * as controller from "./auth.controller.js";

const router = Router();

router.get("/me", controller.me);
router.post("/sign-in", controller.signIn);
router.post("/sign-up", controller.signUp);
router.post("/forgot-password", controller.forgotPassword);
router.post("/reset-password", controller.resetPassword);
router.post("/sign-out", controller.signOut);

export default router;
