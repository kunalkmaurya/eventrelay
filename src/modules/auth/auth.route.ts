import { Router } from "express";

const router = Router();

router.route("/me").get();
router.route("/sign-in").post();
router.route("/sign-up").post();
router.route("/forgot-password").post();
router.route("/forgot-password-link").post();
router.route("/sign-out").get();

export default router;
