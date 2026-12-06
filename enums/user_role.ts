// Every role a user account can have (stored in users.role)
export enum UserRole {
    admin = 'ADMIN',             // full access, including user accounts
    manager = 'MANAGER',         // runs the pharmacy: everything except user accounts
    pharmacist = 'PHARMACIST',   // medicines, orders, customers, reads suppliers
    cashier = 'CASHIER',         // sells: creates orders and customers
    customer = 'CUSTOMER',       // default for new accounts: can only browse medicines
};
