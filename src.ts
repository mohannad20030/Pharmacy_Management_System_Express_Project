import 'dotenv/config';
import express from 'express';
import authRoutes from './routes/auth';
import usersRoutes from './routes/users';
import categoriesRoutes from './routes/categories';
import suppliersRoutes from './routes/suppliers';
import customersRoutes from './routes/customers';
import employeesRoutes from './routes/employees';
import medicinesRoutes from './routes/medicines';
import ordersRoutes from './routes/orders';
import CookieParser from 'cookie-parser';
import cors from 'cors';
import { errorHandler, notFound } from './middleware/error_handler';
import swaggerUi from 'swagger-ui-express';
import { swaggerDocument } from './docs/swagger';

const app = express();

if (!process.env.JWT_SECRET || !process.env.DATABASE_URL) {
    throw new Error('Set JWT_SECRET and DATABASE_URL in .env');
}

app.use(express.json());          // turn JSON bodies into req.body
app.use(CookieParser());          // turn the Cookie header into req.cookies (obj containing all cookies)

// Frontend app
app.use(cors({ //letting your React app talk to the API
    origin: ['http://localhost:5173'],   // the list of websites allowed to call my API
    credentials: true                    // allow cookies to be sent without it there will be no session 
}));

// API documentation page: http://localhost:3000/api-docs
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument, {
    customCss: '.swagger-ui .auth-wrapper { display: none }',   // hide the Authorize button (login uses the cookie)
}));

app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/categories', categoriesRoutes);
app.use('/api/suppliers', suppliersRoutes);
app.use('/api/customers', customersRoutes);
app.use('/api/employees', employeesRoutes);
app.use('/api/medicines', medicinesRoutes);
app.use('/api/orders', ordersRoutes);

app.use(notFound);       // unknown URLs -> 404
app.use(errorHandler);   // catches every error (must be last)

app.listen(3000, () => {
    console.log('Listening to port 3000');
});
