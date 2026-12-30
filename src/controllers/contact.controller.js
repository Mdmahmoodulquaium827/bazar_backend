import * as contactService from "../services/contact.service.js";

export const createContactMessage = async (req, res, next) => {
  try {
    const message = await contactService.createContactMessage(req.body);
    res.status(201).json({
      success: true,
      message: "Message sent successfully",
      data: message,
    });
  } catch (error) {
    next(error);
  }
};
