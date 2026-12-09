
import express from "express";

import {registerInvestor,getAllInvestors,getInvestorById,} from "../controllers/userController.js";

const router = express.Router();

router.post("/register", registerInvestor);
router.get("/", getAllInvestors);
router.get("/:id", getInvestorById);

export default router;
