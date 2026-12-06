// Swagger (OpenAPI 3) description of the Pharmacy Management System API.
// src.ts serves it as an interactive page at http://localhost:3000/api-docs

import { rolePermissions, type Permission } from '../enums/permissions';

// ---------- small helpers, so each endpoint stays short ----------

// "Allowed roles: ADMIN, MANAGER", read from the RBAC table so the docs always match the code
const allowed = (permission: Permission) =>
    'Allowed roles: ' + Object.entries(rolePermissions)
        .filter(([, permissions]) => permissions.includes(permission))
        .map(([role]) => role)
        .join(', ') + '.';

// a JSON body or response that uses one of the schemas below
const json = (schemaName: string) => ({
    content: { 'application/json': { schema: { $ref: `#/components/schemas/${schemaName}` } } },
});

// a response with a description and (optionally) a JSON schema
const response = (description: string, schemaName = 'Error') => ({ description, ...json(schemaName) });

// :id in the URL
const idParam = {
    name: 'id',
    in: 'path',
    required: true,
    description: 'Record id (whole number greater than 0)',
    schema: { type: 'integer', minimum: 1 },
};

// ?page=&limit= on every "GET all"
const pageParams = [
    { name: 'page', in: 'query', description: 'Page number', schema: { type: 'integer', minimum: 1, default: 1 } },
    { name: 'limit', in: 'query', description: 'Records per page', schema: { type: 'integer', minimum: 1, maximum: 100, default: 10 } },
];

// every protected endpoint needs the "session" cookie from login
const loggedIn = [{ cookieAuth: [] }];

// the 5 CRUD endpoints of one entity (categories, medicines, ...)
function crud(options: {
    tag: string;             // section name in the page, e.g. 'Medicines'
    path: string;            // e.g. '/api/medicines'
    one: string;             // e.g. 'medicine'
    schema: string;          // schema of a record, e.g. 'Medicine'
    input: string;           // schema of the POST/PUT body, e.g. 'MedicineInput'
    badReference?: string;   // when a POST/PUT can point to an id that doesn't exist
    deleteNote?: string;     // what happens to related records on DELETE
}) {
    const { tag, path, one, schema, input, badReference, deleteNote } = options;
    const resource = path.split('/').pop();   // '/api/medicines' -> 'medicines'
    const can = (action: string) => allowed(`${resource}:${action}` as Permission);
    const denied = response('Access denied (your role does not have this permission)');
    const notFound = response(`${one[0].toUpperCase() + one.slice(1)} not found`);
    const badBody = response(badReference ? `Validation failed, or ${badReference}` : 'Validation failed');

    return {
        [path]: {
            get: {
                tags: [tag],
                summary: `List ${one}s (paginated)`,
                description: can('read'),
                security: loggedIn,
                parameters: pageParams,
                responses: {
                    200: response(`One page of ${one}s`, `${schema}Page`),
                    400: response('Invalid page or limit'),
                    401: response('Please log in'),
                    403: denied,
                },
            },
            post: {
                tags: [tag],
                summary: `Create a ${one}`,
                description: can('create'),
                security: loggedIn,
                requestBody: { required: true, ...json(input) },
                responses: {
                    201: response(`${one} created`, `${schema}Result`),
                    400: badBody,
                    401: response('Please log in'),
                    403: denied,
                    409: response('A record with this value already exists'),
                },
            },
        },
        [`${path}/{id}`]: {
            get: {
                tags: [tag],
                summary: `Get one ${one}`,
                description: can('read'),
                security: loggedIn,
                parameters: [idParam],
                responses: {
                    200: response(`The ${one}`, `${schema}Result`),
                    400: response('ID must be a number'),
                    401: response('Please log in'),
                    403: denied,
                    404: notFound,
                },
            },
            put: {
                tags: [tag],
                summary: `Update a ${one}`,
                description: can('update') + ' Send all fields (PUT replaces the whole record).',
                security: loggedIn,
                parameters: [idParam],
                requestBody: { required: true, ...json(input) },
                responses: {
                    200: response(`${one} updated`, `${schema}Result`),
                    400: badBody,
                    401: response('Please log in'),
                    403: denied,
                    404: notFound,
                    409: response('A record with this value already exists'),
                },
            },
            delete: {
                tags: [tag],
                summary: `Delete a ${one}`,
                description: can('delete') + (deleteNote ? ' ' + deleteNote : ''),
                security: loggedIn,
                parameters: [idParam],
                responses: {
                    200: response(`${one} deleted`, 'Message'),
                    400: response('ID must be a number'),
                    401: response('Please log in'),
                    403: denied,
                    404: notFound,
                    409: response('This record is used by other records and cannot be deleted'),
                },
            },
        },
    };
}

// a record schema + its "page" and "result" response wrappers
function recordSchemas(name: string, properties: object) {
    return {
        [name]: { type: 'object', properties },
        [`${name}Result`]: {
            type: 'object',
            properties: {
                success: { type: 'boolean', example: true },
                message: { type: 'string' },
                data: { $ref: `#/components/schemas/${name}` },
            },
        },
        [`${name}Page`]: {
            type: 'object',
            properties: {
                success: { type: 'boolean', example: true },
                data: { type: 'array', items: { $ref: `#/components/schemas/${name}` } },
                pagination: { $ref: '#/components/schemas/Pagination' },
            },
        },
    };
}

// ---------- the document ----------

export const swaggerDocument = {
    openapi: '3.0.3',
    info: {
        title: 'Pharmacy Management System API',
        version: '1.0.0',
        description:
            'Express + TypeScript + PostgreSQL.\n\n' +
            '**How to log in here:** open **POST /api/auth/login** below, click **Try it out**, ' +
            'send your email and password, and the browser keeps the `session` cookie. ' +
            'All the locked endpoints then work.\n\n' +
            '**Roles (RBAC):** ADMIN, MANAGER, PHARMACIST, CASHIER, CUSTOMER. ' +
            'Each endpoint lists the roles allowed to use it; other roles get 403. New accounts are CUSTOMER.',
    },
    servers: [{ url: 'http://localhost:3000' }],
    tags: [
        { name: 'Auth', description: 'Register, login, current user, logout' },
        { name: 'Users', description: 'User accounts' },
        { name: 'Categories' },
        { name: 'Medicines' },
        { name: 'Suppliers' },
        { name: 'Customers' },
        { name: 'Employees' },
        { name: 'Orders' },
    ],
    paths: {
        // ----- Auth -----
        '/api/auth/register': {
            post: {
                tags: ['Auth'],
                summary: 'Create an account',
                requestBody: { required: true, ...json('RegisterInput') },
                responses: {
                    201: response('Account created (password is never returned)', 'UserResult'),
                    400: response('Validation failed'),
                    409: response('Email is already registered'),
                },
            },
        },
        '/api/auth/login': {
            post: {
                tags: ['Auth'],
                summary: 'Log in (sets the session cookie)',
                description: 'On success, an HttpOnly cookie named `session` holds the JWT. It expires after JWT_EXPIRES_IN.',
                requestBody: { required: true, ...json('LoginInput') },
                responses: {
                    200: response('Logged in', 'UserResult'),
                    400: response('Validation failed'),
                    401: response('Invalid email or password'),
                },
            },
        },
        '/api/auth/me': {
            get: {
                tags: ['Auth'],
                summary: 'Get the logged-in user',
                security: loggedIn,
                responses: {
                    200: response('The current user', 'UserResult'),
                    401: response('Please log in / session expired / invalid session'),
                },
            },
        },
        '/api/auth/logout': {
            post: {
                tags: ['Auth'],
                summary: 'Log out (clears the session cookie)',
                responses: { 200: response('Logged out', 'Message') },
            },
        },

        // ----- Users -----
        '/api/users': {
            get: {
                tags: ['Users'],
                summary: 'List users (paginated)',
                description: allowed('users:read'),
                security: loggedIn,
                parameters: pageParams,
                responses: {
                    200: response('One page of users', 'UserPage'),
                    401: response('Please log in'),
                    403: response('Access denied (your role does not have this permission)'),
                },
            },
        },
        '/api/users/{id}': {
            get: {
                tags: ['Users'],
                summary: 'Get one user',
                description: 'Your own account, or any account if you are an admin.',
                security: loggedIn,
                parameters: [idParam],
                responses: {
                    200: response('The user', 'UserResult'),
                    400: response('ID must be a number'),
                    401: response('Please log in'),
                    403: response('Access denied'),
                    404: response('User not found'),
                },
            },
        },

        // ----- CRUD entities -----
        ...crud({
            tag: 'Categories', path: '/api/categories', one: 'category',
            schema: 'Category', input: 'CategoryInput',
            deleteNote: 'Medicines in this category are kept; their category_id becomes null.',
        }),
        ...crud({
            tag: 'Medicines', path: '/api/medicines', one: 'medicine',
            schema: 'Medicine', input: 'MedicineInput',
            badReference: 'the category_id does not exist',
            deleteNote: 'Fails with 409 if the medicine has orders.',
        }),
        ...crud({
            tag: 'Suppliers', path: '/api/suppliers', one: 'supplier',
            schema: 'Supplier', input: 'SupplierInput',
            deleteNote: "The supplier's links to medicines are removed too.",
        }),
        ...crud({
            tag: 'Customers', path: '/api/customers', one: 'customer',
            schema: 'Customer', input: 'CustomerInput',
            deleteNote: "The customer's orders are kept; their customer_id becomes null.",
        }),
        ...crud({
            tag: 'Employees', path: '/api/employees', one: 'employee',
            schema: 'Employee', input: 'EmployeeInput',
            deleteNote: 'Fails with 409 if the employee has orders.',
        }),
        ...crud({
            tag: 'Orders', path: '/api/orders', one: 'order',
            schema: 'Order', input: 'OrderInput',
            badReference: 'the customer_id, medicine_id or employee_id does not exist',
        }),
    },
    components: {
        securitySchemes: {
            cookieAuth: { type: 'apiKey', in: 'cookie', name: 'session' },
        },
        schemas: {
            // ----- shared -----
            Error: {
                type: 'object',
                properties: {
                    success: { type: 'boolean', example: false },
                    error: {
                        type: 'object',
                        properties: {
                            message: { type: 'string', example: 'Validation failed' },
                            details: {
                                description: 'Field errors (validation) or database details',
                                example: [{ field: 'price', message: 'price must be greater than 0' }],
                            },
                        },
                    },
                },
            },
            Message: {
                type: 'object',
                properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string', example: 'Deleted.' },
                },
            },
            Pagination: {
                type: 'object',
                properties: {
                    total: { type: 'integer', example: 10 },
                    page: { type: 'integer', example: 1 },
                    limit: { type: 'integer', example: 10 },
                    totalPages: { type: 'integer', example: 1 },
                },
            },

            // ----- auth / users -----
            RegisterInput: {
                type: 'object',
                required: ['name', 'email', 'password'],
                properties: {
                    name: { type: 'string', minLength: 2, maxLength: 100, example: 'Mohannad' },
                    email: { type: 'string', format: 'email', maxLength: 255, example: 'mo@test.com' },
                    password: { type: 'string', minLength: 8, maxLength: 100, example: 'secret123' },
                },
            },
            LoginInput: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                    email: { type: 'string', format: 'email', example: 'mo@test.com' },
                    password: { type: 'string', example: 'secret123' },
                },
            },
            ...recordSchemas('User', {
                id: { type: 'integer', example: 1 },
                name: { type: 'string', example: 'Mohannad' },
                email: { type: 'string', example: 'mo@test.com' },
                role: { type: 'string', enum: ['ADMIN', 'MANAGER', 'PHARMACIST', 'CASHIER', 'CUSTOMER'], example: 'CUSTOMER' },
            }),

            // ----- categories -----
            CategoryInput: {
                type: 'object',
                required: ['category_name'],
                properties: {
                    category_name: { type: 'string', minLength: 2, maxLength: 50, example: 'Antihistamines' },
                },
            },
            ...recordSchemas('Category', {
                category_id: { type: 'integer', example: 1 },
                category_name: { type: 'string', example: 'Analgesics' },
            }),

            // ----- medicines -----
            MedicineInput: {
                type: 'object',
                required: ['medicine_name', 'price', 'stock', 'expiry_date'],
                properties: {
                    medicine_name: { type: 'string', minLength: 2, maxLength: 100, example: 'Aspirin' },
                    price: { type: 'number', minimum: 0, exclusiveMinimum: true, example: 4.25 },
                    stock: { type: 'integer', minimum: 0, example: 50 },
                    expiry_date: { type: 'string', format: 'date', example: '2028-01-31' },
                    category_id: { type: 'integer', minimum: 1, nullable: true, example: 1 },
                },
            },
            ...recordSchemas('Medicine', {
                medicine_id: { type: 'integer', example: 1 },
                medicine_name: { type: 'string', example: 'Panadol' },
                price: { type: 'string', description: 'NUMERIC comes back as text', example: '3.50' },
                stock: { type: 'integer', example: 200 },
                expiry_date: { type: 'string', format: 'date', example: '2028-03-31' },
                category_id: { type: 'integer', nullable: true, example: 1 },
            }),

            // ----- suppliers -----
            SupplierInput: {
                type: 'object',
                required: ['supplier_name', 'phone'],
                properties: {
                    supplier_name: { type: 'string', minLength: 2, maxLength: 100, example: 'Medco' },
                    phone: { type: 'string', minLength: 1, maxLength: 20, example: '+961 1 700 800' },
                },
            },
            ...recordSchemas('Supplier', {
                supplier_id: { type: 'integer', example: 1 },
                supplier_name: { type: 'string', example: 'Mercury Pharma' },
                phone: { type: 'string', example: '+961 1 482 300' },
            }),

            // ----- customers -----
            CustomerInput: {
                type: 'object',
                required: ['full_name', 'phone'],
                properties: {
                    full_name: { type: 'string', minLength: 2, maxLength: 100, example: 'Rami Saad' },
                    phone: { type: 'string', minLength: 1, maxLength: 20, example: '+961 70 999 000' },
                    email: { type: 'string', format: 'email', maxLength: 100, nullable: true, example: 'rami@gmail.com' },
                    city: { type: 'string', maxLength: 50, nullable: true, example: 'Saida' },
                },
            },
            ...recordSchemas('Customer', {
                customer_id: { type: 'integer', example: 1 },
                full_name: { type: 'string', example: 'Ahmad Hijazi' },
                phone: { type: 'string', example: '+961 70 112 233' },
                email: { type: 'string', nullable: true, example: 'ahmad@gmail.com' },
                city: { type: 'string', nullable: true, example: 'Haret Saida' },
            }),

            // ----- employees -----
            EmployeeInput: {
                type: 'object',
                required: ['full_name', 'salary'],
                properties: {
                    full_name: { type: 'string', minLength: 2, maxLength: 100, example: 'Ali Hamdan' },
                    role: { type: 'string', enum: ['Pharmacist', 'Cashier', 'Manager'], default: 'Cashier', example: 'Pharmacist' },
                    salary: { type: 'number', minimum: 0, exclusiveMinimum: true, example: 1100 },
                },
            },
            ...recordSchemas('Employee', {
                employee_id: { type: 'integer', example: 1 },
                full_name: { type: 'string', example: 'Mohannad Kaddoura' },
                role: { type: 'string', enum: ['Pharmacist', 'Cashier', 'Manager'], example: 'Manager' },
                salary: { type: 'string', description: 'NUMERIC comes back as text', example: '1500.00' },
            }),

            // ----- orders -----
            OrderInput: {
                type: 'object',
                required: ['medicine_id', 'employee_id', 'quantity', 'order_date'],
                properties: {
                    customer_id: { type: 'integer', minimum: 1, nullable: true, description: 'Leave out or null for a walk-in customer', example: 1 },
                    medicine_id: { type: 'integer', minimum: 1, example: 1 },
                    employee_id: { type: 'integer', minimum: 1, example: 2 },
                    quantity: { type: 'integer', minimum: 1, example: 2 },
                    order_date: { type: 'string', format: 'date', example: '2026-12-05' },
                },
            },
            ...recordSchemas('Order', {
                order_id: { type: 'integer', example: 1 },
                customer_id: { type: 'integer', nullable: true, example: 3 },
                medicine_id: { type: 'integer', example: 3 },
                employee_id: { type: 'integer', example: 2 },
                quantity: { type: 'integer', example: 1 },
                order_date: { type: 'string', format: 'date', example: '2026-11-02' },
            }),
        },
    },
};
