
import express from "express";

import {createUser,getAllInvestors,loginUser,} from "../controllers/userController.js";

const userRouter = express.Router();

userRouter.post("/register", createUser);
userRouter.get("/", getAllInvestors);
userRouter.post("/login", loginUser);

export default userRouter;
