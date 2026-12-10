
import express from "express";

import {createUser,getAllInvestors,loginUser,getUserById} from "../controllers/userController.js";

const userRouter = express.Router();

userRouter.post("/register", createUser);
userRouter.get("/", getAllInvestors);
userRouter.post("/login", loginUser);
userRouter.get("/nic/:nic", getUserById);

export default userRouter;
