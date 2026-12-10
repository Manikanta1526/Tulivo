# Tulivo — Silk-Thread Bangles E-Commerce Platform

Tulivo is a full-stack e-commerce web application built to showcase and sell handcrafted silk-thread bangles and fashion accessories online.

---

## Key Features
* **Product Catalog & Variants:** Browse bangles and accessories with product images, category filtering, pricing, and color variations.
* **Shopping Cart & Checkout:** Add items by color variant, adjust quantities, and place orders via **Cash on Delivery (COD)**.
* **Authentication & Security:** User registration, login, session management, **BCrypt** password hashing, and **CSRF token (`X-XSRF-TOKEN`)** protection for state-changing requests like logout.
* **Inventory & Order Management:** Backend REST APIs connected to PostgreSQL to manage products, customer orders, and automatic stock updates.

---

## Tech Stack
* **Frontend:** React, JavaScript (ES6+), HTML5, CSS3
* **Backend:** Java, Spring Boot, Spring Security, Spring Data JPA
* **Database:** PostgreSQL

---

## Project Structure
```text
Tulivo/
├── backend/       # Spring Boot REST API & Spring Security configuration
├── frontend/      # React user interface
└── README.md
```

---

## Getting Started (Run Locally)

### Prerequisites
* Java 17+ & Maven
* Node.js (v18+) & npm
* PostgreSQL

### 1. Clone the Repository
```bash
git clone https://github.com
cd Tulivo
```

### 2. Backend Setup (Spring Boot)
1. Create a PostgreSQL database (e.g., `tulivo_db`).
2. Configure your database credentials in `backend/src/main/resources/application.properties`:
   ```properties
   spring.datasource.url=jdbc:postgresql://localhost:5432/tulivo_db
   spring.datasource.username=your_db_username
   spring.datasource.password=your_db_password
   ```
3. Run the backend server:
   ```bash
   cd backend
   ./mvnw spring-boot:run
   ```

### 3. Frontend Setup (React)
1. Open a new terminal and navigate to the frontend folder:
   ```bash
   cd frontend
   npm install
   npm start
   ```
2. Open `http://localhost:3000` (or `http://localhost:5173` if using Vite) in your browser.

---

## Author
**Manikanta** — [GitHub Profile](https://github.com)
