const express = require('express');
const jwt = require('jsonwebtoken');
let books = require("./booksdb.js");
const regd_users = express.Router();

let users = [];

// Check if a username already exists (returns true if it exists)
const isValid = (username) => {
  return users.some(user => user.username === username);
};

// Validate username + password combo
const authenticatedUser = (username, password) => {
  return users.some(user => user.username === username && user.password === password);
};

//only registered users can login
regd_users.post("/login", (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ message: "Username and password required" });
  }
  if (authenticatedUser(username, password)) {
    // Create JWT token (payload kept minimal)
    const accessToken = jwt.sign({ data: username }, "access", { expiresIn: 60 * 60 });
    // Store in session for subsequent auth middleware checks
    req.session.authorization = { accessToken, username };
    return res.status(200).json({ message: "Login successful" });
  }
  return res.status(401).json({ message: "Invalid credentials" });
});

// Add a book review
// Add or modify a book review (user must be authenticated)
regd_users.put("/auth/review/:isbn", (req, res) => {
  const isbn = req.params.isbn;
  const reviewText = req.body.review;
  if (!reviewText) return res.status(400).json({ message: "Review text required" });
  if (!books[isbn]) return res.status(404).json({ message: "Book not found" });
  const username = req.session?.authorization?.username;
  if (!username) return res.status(403).json({ message: "Not authenticated" });
  books[isbn].reviews[username] = reviewText;
  return res.status(200).json({ message: "Review added/updated", reviews: books[isbn].reviews });
});

// Delete the logged-in user's review for a book
regd_users.delete("/auth/review/:isbn", (req, res) => {
  const isbn = req.params.isbn;
  if (!books[isbn]) return res.status(404).json({ message: "Book not found" });
  const username = req.session?.authorization?.username;
  if (!username) return res.status(403).json({ message: "Not authenticated" });
  if (books[isbn].reviews[username]) {
    delete books[isbn].reviews[username];
    return res.status(200).json({ message: "Review deleted", reviews: books[isbn].reviews });
  }
  return res.status(404).json({ message: "No review by this user for this book" });
});

module.exports.authenticated = regd_users;
module.exports.isValid = isValid;
module.exports.users = users;
