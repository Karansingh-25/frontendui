import React, { useState, useEffect, useMemo } from "react";
// Assuming the CSS file is imported in the entry point (e.g., index.js or App.js) of your React setup.
// For this single-file environment, we assume the CSS is loaded globally.

// Define the base URL for our Spring Boot backend
const API_URL = "http://localhost:8080/api/transactions";

// Function to format currency
const formatCurrency = (amount) => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
};

// Main functional component
const App = () => {
  // State for all transactions
  const [transactions, setTransactions] = useState([]);

  // State for the new transaction form
  const [newTransaction, setNewTransaction] = useState({
    description: "",
    amount: "",
    type: "EXPENSE", // Default to Expense
  });

  // State for loading status
  const [isLoading, setIsLoading] = useState(false);

  // State for error messages
  const [error, setError] = useState(null);

  // Define JS constants matching CSS colors for use in inline styles (where needed)
  const EXPENSE_COLOR = "#F44336";
  const INCOME_COLOR = "#2196F3";

  // --- API Functions ---

  // 1. Fetch all transactions
  const fetchTransactions = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch(API_URL);
      if (!response.ok) {
        throw new Error("Failed to fetch transactions.");
      }
      const data = await response.json();
      // Sort transactions so the latest ones show up first (optional but nice UX)
      setTransactions(data.sort((a, b) => new Date(b.date) - new Date(a.date)));
    } catch (err) {
      console.error("Fetch error:", err);
      setError(
        "Could not connect to the backend API. Please ensure the Spring Boot server is running on port 8080."
      );
    } finally {
      setIsLoading(false);
    }
  };

  // Run once on component mount to load initial data
  useEffect(() => {
    fetchTransactions();
  }, []);

  // 2. Add a new transaction
  const handleAddTransaction = async (e) => {
    e.preventDefault();

    // Basic validation
    if (
      !newTransaction.description ||
      !newTransaction.amount ||
      newTransaction.amount <= 0
    ) {
      setError("Please enter a valid description and a positive amount.");
      return;
    }

    setIsLoading(true);
    setError(null);

    const payload = {
      description: newTransaction.description,
      // Convert amount string to number, handling sign based on type
      amount:
        newTransaction.type === "INCOME"
          ? parseFloat(newTransaction.amount)
          : -parseFloat(newTransaction.amount),
      type: newTransaction.type,
    };

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error("Failed to add transaction.");
      }

      // Fetch the updated list after adding
      await fetchTransactions();

      // Clear the form
      setNewTransaction({ description: "", amount: "", type: "EXPENSE" });
    } catch (err) {
      console.error("Add error:", err);
      setError("Failed to add transaction. Check console for details.");
    } finally {
      setIsLoading(false);
    }
  };

  // 3. Delete a transaction
  const handleDeleteTransaction = async (id) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Failed to delete transaction.");
      }

      // Update state by filtering out the deleted transaction
      setTransactions((prev) => prev.filter((t) => t.id !== id));
    } catch (err) {
      console.error("Delete error:", err);
      setError("Failed to delete transaction. Check console for details.");
    } finally {
      setIsLoading(false);
    }
  };

  // --- Computed Values (useMemo for efficiency) ---

  // Calculate the total balance
  const totalBalance = useMemo(() => {
    return transactions.reduce((acc, t) => acc + t.amount, 0);
  }, [transactions]);

  // Format the balance for display
  const balanceDisplay = formatCurrency(totalBalance);

  // Format transaction date nicely
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  // --- Render Functions ---

  const TransactionList = ({ transactions }) => (
    <div className="transactions-list">
      <h3>History</h3>
      {transactions.length === 0 ? (
        <p style={{ textAlign: "center", color: "#666" }}>
          No transactions recorded yet.
        </p>
      ) : (
        transactions.map((t) => {
          // Determine CSS class based on sign (since we saved income as positive and expense as negative)
          const isExpense = t.amount < 0;
          const sign = isExpense ? "-" : "+";
          const absoluteAmount = Math.abs(t.amount);

          return (
            <div
              key={t.id}
              className={`transaction-item ${isExpense ? "expense" : "income"}`}
            >
              <div className="transaction-info">
                <span className="desc">{t.description}</span>
                <span className="date"> ({formatDate(t.date)})</span>
              </div>
              <div
                className={`amount ${
                  isExpense ? "expense-text" : "income-text"
                }`}
              >
                {sign}
                {formatCurrency(absoluteAmount)}
              </div>
              <button
                className="delete-btn"
                onClick={() => handleDeleteTransaction(t.id)}
                disabled={isLoading}
              >
                &#10005; {/* X icon */}
              </button>
            </div>
          );
        })
      )}
    </div>
  );

  return (
    <div className="money-manager-container">
      <h1>Money Manager</h1>

      <div className="balance">
        <h2>YOUR CURRENT BALANCE</h2>
        <div className="total-amount">{balanceDisplay}</div>
      </div>

      <div className="form-container">
        <h3>Add New Transaction</h3>

        {/* Error/Loading Display */}
        {isLoading && (
          <p style={{ color: "blue", textAlign: "center" }}>
            Loading or saving...
          </p>
        )}
        {/* FIX: Use the JS constant for color in inline style */}
        {error && (
          <p
            style={{
              color: EXPENSE_COLOR,
              fontWeight: "bold",
              textAlign: "center",
            }}
          >
            Error: {error}
          </p>
        )}

        <form onSubmit={handleAddTransaction}>
          <div className="form-group">
            <label htmlFor="description">Description</label>
            <input
              type="text"
              id="description"
              placeholder="e.g., Groceries or Salary"
              value={newTransaction.description}
              onChange={(e) =>
                setNewTransaction({
                  ...newTransaction,
                  description: e.target.value,
                })
              }
              required
              disabled={isLoading}
            />
          </div>

          <div className="form-group">
            <label htmlFor="amount">Amount (Positive Value)</label>
            <input
              type="number"
              id="amount"
              placeholder="Enter amount..."
              value={newTransaction.amount}
              onChange={(e) =>
                setNewTransaction({ ...newTransaction, amount: e.target.value })
              }
              min="0.01"
              step="0.01"
              required
              disabled={isLoading}
            />
          </div>

          <div className="form-group">
            <label htmlFor="type">Type</label>
            <select
              id="type"
              value={newTransaction.type}
              onChange={(e) =>
                setNewTransaction({ ...newTransaction, type: e.target.value })
              }
              disabled={isLoading}
            >
              <option value="EXPENSE">Expense</option>
              <option value="INCOME">Income</option>
            </select>
          </div>

          <button type="submit" className="add-btn" disabled={isLoading}>
            Add Transaction
          </button>
        </form>
      </div>

      {/* Transaction List Component */}
      <TransactionList transactions={transactions} />
    </div>
  );
};

export default App;
