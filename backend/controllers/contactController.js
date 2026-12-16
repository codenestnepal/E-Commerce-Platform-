const Contact = require("../model/contact");
const { isDbConnected, isValidObjectId } = require("../config/security");

const memoryContacts = [];

const submitContact = async (req, res) => {
  try {
    const { fullName, email, subject, message } = req.body;

    if (isDbConnected()) {
      const newContact = new Contact({ fullName, email, subject, message });
      await newContact.save();
      return res.status(201).json({
        success: true,
        message: "Contact form submitted successfully",
        data: newContact
      });
    }

    const entry = {
      _id: "cnt_" + Date.now(),
      fullName,
      email,
      subject,
      message,
      status: "unread",
      createdAt: new Date().toISOString()
    };
    memoryContacts.unshift(entry);
    return res.status(201).json({
      success: true,
      message: "Contact form submitted successfully",
      data: entry
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to submit contact form",
      error: error.message
    });
  }
};

const getAllContacts = async (req, res) => {
  try {
    if (isDbConnected()) {
      const contacts = await Contact.find().sort({ createdAt: -1 }).lean();
      return res.status(200).json({
        success: true,
        count: contacts.length,
        data: contacts
      });
    }
    return res.status(200).json({
      success: true,
      count: memoryContacts.length,
      data: memoryContacts
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch contact messages",
      error: error.message
    });
  }
};

const getContactById = async (req, res) => {
  try {
    const { id } = req.params;
    if (isDbConnected()) {
      if (!isValidObjectId(id)) {
        return res.status(400).json({ success: false, message: "Invalid contact ID." });
      }
      const contact = await Contact.findById(id);
      if (!contact) {
        return res.status(404).json({ success: false, message: "Contact message not found" });
      }
      if (contact.status === "unread") {
        contact.status = "read";
        await contact.save();
      }
      return res.status(200).json({ success: true, data: contact });
    }

    const contact = memoryContacts.find((c) => c._id === id);
    if (!contact) {
      return res.status(404).json({ success: false, message: "Contact message not found" });
    }
    contact.status = "read";
    return res.status(200).json({ success: true, data: contact });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch contact message",
      error: error.message
    });
  }
};

const deleteContact = async (req, res) => {
  try {
    const { id } = req.params;
    if (isDbConnected()) {
      if (!isValidObjectId(id)) {
        return res.status(400).json({ success: false, message: "Invalid contact ID." });
      }
      const contact = await Contact.findByIdAndDelete(id);
      if (!contact) {
        return res.status(404).json({ success: false, message: "Contact message not found" });
      }
      return res.status(200).json({ success: true, message: "Contact message deleted successfully" });
    }

    const idx = memoryContacts.findIndex((c) => c._id === id);
    if (idx === -1) {
      return res.status(404).json({ success: false, message: "Contact message not found" });
    }
    memoryContacts.splice(idx, 1);
    return res.status(200).json({ success: true, message: "Contact message deleted successfully" });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to delete contact message",
      error: error.message
    });
  }
};

module.exports = {
  submitContact,
  getAllContacts,
  getContactById,
  deleteContact
};
