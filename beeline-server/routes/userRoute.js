
import express from "express";

import {createUser,getAllInvestors,loginUser,getUserById,createShareholder,getAllShareholders,deleteUser,updateShareholder,getShareholderById} from "../controllers/userController.js";

const userRouter = express.Router();

userRouter.post("/register", createUser);
userRouter.post("/share", createShareholder);
userRouter.get("/", getAllInvestors);
userRouter.post("/login", loginUser);
userRouter.get("/nic/:nic", getUserById);
userRouter.get("/shareholder/:idNumber", getShareholderById);
userRouter.get("/shareholders", getAllShareholders);
userRouter.delete("/delete/:idNumber", deleteUser);
userRouter.put("/update/shareholder/:idNumber", updateShareholder);


export default userRouter;
