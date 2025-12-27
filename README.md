# SuperERP Backend

NestJS backend for the SuperERP system with PostgreSQL, Prisma, and Supabase JWT authentication.

## Features

- **NestJS Framework** - Modern, scalable Node.js framework
- **PostgreSQL** - Database with Prisma ORM
- **JWT Authentication** - Secure token-based authentication
- **Supabase Integration** - Optional Supabase authentication
- **Swagger API Documentation** - Available at `/api`
- **TypeScript** - Full type safety

## Prerequisites

- Node.js (v18 or higher)
- PostgreSQL database
- Supabase account (optional, for authentication)

## Installation

1. Install dependencies:
```bash
npm install
```

2. Set up environment variables:
```bash
cp .env.example .env
# Edit .env with your configuration
```

3. Set up the database:
```bash
# Generate Prisma Client
npm run prisma:generate

# Run migrations
npm run prisma:migrate
```

## Running the Application

```bash
# Development
npm run start:dev

# Production
npm run build
npm run start:prod
```

The API will be available at `http://localhost:3001`
Swagger documentation at `http://localhost:3001/api`

## API Endpoints

### Authentication
- `POST /auth/login` - User login
- `POST /auth/register` - User registration
- `GET /auth/profile` - Get current user profile

### Users
- `GET /users` - Get all users
- `GET /users/:id` - Get user by ID

### Customers
- `GET /customers` - Get all customers
- `POST /customers` - Create customer
- `GET /customers/:id` - Get customer by ID
- `PATCH /customers/:id` - Update customer
- `DELETE /customers/:id` - Delete customer

### Products
- `GET /products` - Get all products
- `POST /products` - Create product
- `GET /products/:id` - Get product by ID
- `PATCH /products/:id` - Update product
- `DELETE /products/:id` - Delete product

### Invoices
- `GET /invoices` - Get all invoices
- `POST /invoices` - Create invoice
- `GET /invoices/:id` - Get invoice by ID

### Sales
- `GET /sales` - Get all sales
- `GET /sales/:id` - Get sale by ID
- `GET /sales/report/range` - Get sales by date range

## Database Schema

The database schema is defined in `prisma/schema.prisma`. Key models include:

- User (Employees)
- Customer
- Product
- Brand
- Stock
- Invoice
- InvoiceItem
- Sale
- Return
- DuePayment
- Asset
- Expense
- Income
- CashTransaction

## Environment Variables

- `DATABASE_URL` - PostgreSQL connection string
- `JWT_SECRET` - Secret key for JWT tokens
- `SUPABASE_URL` - Supabase project URL
- `SUPABASE_ANON_KEY` - Supabase anonymous key
- `SUPABASE_JWT_SECRET` - Supabase JWT secret
- `PORT` - Server port (default: 3001)
- `FRONTEND_URL` - Frontend URL for CORS
