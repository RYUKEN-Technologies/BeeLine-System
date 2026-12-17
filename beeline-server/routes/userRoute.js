
import express from "express";

import {createUser,getAllInvestors,loginUser,getUserById,createShareholder,approveUser,rejectUser,getPendingUsers,getApprovedUsers,getRejectedUsers} from "../controllers/userController.js";

const userRouter = express.Router();

userRouter.post("/register", createUser);
userRouter.post("/", createShareholder);
userRouter.get("/", getAllInvestors);
userRouter.post("/login", loginUser);
userRouter.get("/nic/:nic", getUserById);
userRouter.post("/approve/:nic", approveUser);
userRouter.post("/reject/:nic", rejectUser);
userRouter.get("/pending", getPendingUsers);
userRouter.get("/approved", getApprovedUsers);
userRouter.get("/rejected", getRejectedUsers);

export default userRouter;
