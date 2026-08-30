const express = require('express');
const bodyParser = require('body-parser');
const nodemailer = require('nodemailer');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
app.use(bodyParser.json());
app.use(cors());
app.use(express.static(path.join(__dirname, 'docs'))); 

// Nodemailer transporter
const transporter = nodemailer.createTransport({
  service: 'gmail', // or 'Outlook365'
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

// Config route
app.get('/api/config', (req, res) => {
  res.json({
    csrfToken: 'secure-token',
    portfolioUrl: 'https://carecoatpainting.com.au/portfolio'
  });
});

// Contact form route
app.post('/api/contact', async (req, res) => {
  const { name, email, message } = req.body;
  try {
    await transporter.sendMail({
      from: email,
      to: process.env.SMTP_USER,
      replyTo: email,
      subject: `New Contact Message from ${name}`,
      text: `From: ${name} <${email}>\n\n${message}`
    });
    res.json({ message: 'Message sent successfully!' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to send message.' });
  }
});

// Service request route
app.post('/api/service-requests', async (req, res) => {
  const { serviceType, location, email, preferredDate, details } = req.body;
  try {
    await transporter.sendMail({
      from: email,   // ✅ fixed
      to: process.env.SMTP_USER,
      replyTo: email,
      subject: `New Service Request: ${serviceType}`,
      text: `Service Type: ${serviceType}
Location: ${location}
Preferred Date: ${preferredDate}
Email: ${email}

Details:
${details}`
    });
    res.json({ message: 'Service request submitted successfully!' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to submit request.' });
  }
});

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
