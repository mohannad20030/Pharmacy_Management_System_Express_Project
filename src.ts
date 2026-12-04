import 'dotenv/config';
import express from 'express';
import authRoutes from './src/routes/auth';
import usersRoutes from './src/routes/users';
import categoriesRoutes from './src/routes/categories';
import CookieParser from 'cookie-parser';
import cors from 'cors';
import { errorHandler, notFound } from './src/middleware/error_handler';

const app = express();

if (!process.env.JWT_SECRET || !process.env.DATABASE_URL) {
    throw new Error('Set JWT_SECRET and DATABASE_URL in .env');
}

app.use(express.json());          // turn JSON bodies into req.body
app.use(CookieParser());          // turn the Cookie header into req.cookies

// Frontend app
app.use(cors({
    origin: ['http://localhost:5173'],   // who is allowed
    credentials: true                    // allow cookies too
}));

app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/categories', categoriesRoutes);

app.use(notFound);       // unknown URLs -> 404
app.use(errorHandler);   // catches every error (must be last)

app.listen(3000, () => {
    console.log('Listening to port 3000');
});