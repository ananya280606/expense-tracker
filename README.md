# 💰 Expense Tracker

A full-stack expense management application that helps users record daily expenses, manage transactions, track spending patterns, and monitor their finances through a clean, responsive, and user-friendly interface.

## ✨ Features

### 💸 Expense Management

- Add expenses with a title, amount, category, date, and optional notes.
- View, edit, and delete existing expenses.
- Undo deleted expenses within a 5-second window.
- Update expense amounts directly from the expense list.
- Validate expense details before saving.

### 📊 Expense Overview

- View total spending.
- Track the total number of recorded expenses.
- Identify the highest expense.
- View category-wise spending through visual progress bars.

### 🔍 Search, Filtering and Sorting

- Search expenses by title or note.
- Filter expenses by category.
- Filter transactions by month.
- Sort expenses by date or amount.

### 🎨 User Experience

- Light and dark themes with saved preferences.
- Responsive interface for desktop, tablet, and mobile devices.
- Toast notifications for user actions.
- Loading and error states.
- Back-to-top button for easier navigation.
- Reduced-motion support for improved accessibility.

### ⚙️ API and Error Handling

- RESTful API built with Express.js.
- Input validation and duplicate expense detection.
- Centralized API error handling.
- Request timeout and retry handling on the frontend.
- Cancellation of outdated search and filter requests.
- JSON-based file storage for expense records.

## 🛠️ Technology Stack

### Frontend

- HTML5
- CSS3
- JavaScript (ES Modules)
- Vite

### Backend

- Node.js
- Express.js
- REST API
- JSON file storage

### Development Tools

- npm
- Nodemon
- Git
- GitHub
- Postman

## 📁 Project Structure
```
expense-tracker/
│
├── client/
│   ├── public/
│   ├── src/
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── store/
│   │   │   └── expenseStore.js
│   │   ├── ui/
│   │   │   └── render.js
│   │   ├── utils/
│   │   │   └── helpers.js
│   │   ├── main.js
│   │   └── style.css
│   ├── .env.example
│   ├── .gitignore
│   ├── index.html
│   └── package.json
│
├── server/
│   ├── data/
│   │   └── expenses.json
│   ├── server.js
│   ├── package.json
│   └── package-lock.json
│
├── .gitignore
└── README.md
```

## 🚀 Getting Started

### Prerequisites

Make sure the following tools are installed:

- [Node.js](https://nodejs.org/)
- npm
- [Git](https://git-scm.com/)

### 1. Clone the Repository
```
git clone https://github.com/ananya280606/expense-tracker.git
cd expense-tracker
```

### 2. Set Up the Backend

Navigate to the server directory:
```
cd server
npm install
```

Start the backend development server:
```
npm run dev
```

The backend runs at:
```
http://localhost:3000
```

Nodemon automatically restarts the server when backend files change.

The server uses port `3000` by default. This can be changed using the `PORT` environment variable.

### 3. Set Up the Frontend

Open a separate terminal and navigate to the client directory:
```
cd client
npm install
```

Create a `.env` file in the `client` directory and configure the backend API URL:
```
VITE_API_URL=http://localhost:3000
```

Start the frontend development server:
```
npm run dev
```

Open the local URL displayed in the terminal by Vite.

### 4. Build for Production

From the client directory, run:
```
npm run build
```

The optimized production build is generated in:
```
client/dist/
```

## 🔗 API Documentation

The backend provides the following REST API endpoints:

| Method | Endpoint              | Description                 |
| ------ | --------------------- | --------------------------- |
| GET    | `/health`             | Check API health            |
| GET    | `/api/expenses`       | Retrieve expenses           |
| GET    | `/api/expenses/stats` | Retrieve expense statistics |
| GET    | `/api/expenses/:id`   | Retrieve a specific expense |
| POST   | `/api/expenses`       | Create a new expense        |
| PUT    | `/api/expenses/:id`   | Update an entire expense    |
| PATCH  | `/api/expenses/:id`   | Partially update an expense |
| DELETE | `/api/expenses/:id`   | Delete an expense           |

### Query Parameters

The `GET /api/expenses` endpoint supports the following query parameters:

| Parameter  | Description                                     |
| ---------- | ----------------------------------------------- |
| `category` | Filter expenses by category                     |
| `month`    | Filter expenses by month using `YYYY-MM` format |
| `search`   | Search by expense title or note                 |
| `sort`     | Sort expenses by `date` or `amount`             |

Example:
```
GET /api/expenses?category=food&month=YYYY-MM&sort=amount
```

The expense statistics endpoint supports month-based filtering:
```
GET /api/expenses/stats?month=YYYY-MM
```

### Validation and Error Handling

The backend validates expense data before processing requests.

- Expense titles must contain between 1 and 100 characters.
- Expense amounts must be positive and have at most two decimal places.
- Categories must belong to the supported category list.
- Expense dates must be valid and cannot be in the future.
- Notes are optional and limited to 200 characters.
- Duplicate expenses are detected using their title, date, and amount.
- Invalid requests return appropriate HTTP error responses.
- Unknown routes return a JSON 404 response.

## 💾 Data Storage

The application uses a JSON file for storing expense records instead of an external database.

Expense data is maintained in:
```
server/data/expenses.json
```

The backend uses Node.js file system operations to read and update expense records. Changes made through the application are persisted in this file.

## 🔐 Environment Configuration

The frontend uses a Vite environment variable to connect to the backend:
```
VITE_API_URL=http://localhost:3000
```

Keep the actual `.env` file out of version control. The `.env.example` file can be used to document the required environment variable for other developers.

## 🔮 Future Enhancements

- User authentication and individual expense accounts.
- Database integration for scalable data management.
- Downloadable expense reports in CSV or PDF format.
- Budget planning and spending limits.
- Advanced spending analytics and visualizations.

---

## 👩‍💻 Author

**Ananya**  
Developed as part of the internship project at **Codeways Technologies**.