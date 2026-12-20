
import express from "express";

import {createUser,getAllInvestors,loginUser,getUserById,createShareholder,} from "../controllers/userController.js";

const userRouter = express.Router();

userRouter.post("/register", createUser);
userRouter.post("/share", createShareholder);
userRouter.get("/", getAllInvestors);
userRouter.post("/login", loginUser);
userRouter.get("/nic/:nic", getUserById);


export default userRouter;
