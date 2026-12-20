import express from 'express';
import bodyParser from 'body-parser';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';


import userRouter from './routes/userRoute.js';
import expenseRouter from './routes/expenseRoute.js';
import customerRouter from './routes/customerRoute.js';

dotenv.config();

const app = express();
app.use(cors());
app.use(bodyParser.json());

app.use(
    (req, res, next) => {
        if (req.method === "POST" && req.path === "/api/users/login") {
            return next();
        }

        const tokenString = req.header("Authorization");
        if(tokenString != null){
            const token = tokenString.replace("Bearer ", "");

            jwt.verify(token, process.env.JWT_KEY,
                (err, decoded) => {
                    if(decoded != null){
                        req.user = decoded;
                        next();
                    }else{
                            res.status(401).json({
                                success: false,
                                message: "Invalid token"
                            })
                        }
                    }
                )}else{
                next()
            }
    })
app.use('/api/users', userRouter);
app.use('/api/expenses', expenseRouter);
app.use('/api/customers', customerRouter);

mongoose.connect(process.env.MONGO_URL)
.then(() => {
    console.log("Connected to MongoDB");
}).catch(() => {
    console.log("Error connecting to MongoDB");
});
app.listen(3000, () => {
    console.log('Server is running on port 3000');
}); 
