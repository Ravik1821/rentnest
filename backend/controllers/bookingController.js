import Booking from '../models/Booking.js';
import Property from '../models/Property.js';
import User from '../models/User.js';

function generateId(prefix) {
  return `${prefix}_${Math.random().toString(36).substr(2, 9)}`;
}

export const bookVisit = async (req, res) => {
  try {
    const { propertyId, visitDate, visitTime, message } = req.body;
    const customerId = req.user?.userId;

    if (!propertyId || !customerId || !visitDate || !visitTime) {
      return res.status(400).json({ message: "Property, date, and time are required to book a visit." });
    }

    const property = await Property.findById(propertyId);
    if (!property) {
      return res.status(404).json({ message: "Property not found." });
    }

    const newBooking = await Booking.create({
      _id: generateId('b'),
      propertyId,
      customerId,
      ownerId: property.ownerId,
      visitDate,
      visitTime,
      message: message || "",
      status: "Pending"
    });

    return res.status(201).json({
      message: "Visit booked successfully! Waiting for owner's approval.",
      booking: newBooking
    });
  } catch (error) {
    console.error("Book Visit Error:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

export const getCustomerBookings = async (req, res) => {
  try {
    const { customerId } = req.params;
    const bookings = await Booking.find({ customerId });

    const populatedBookings = await Promise.all(
      bookings.map(async (booking) => {
        const property = await Property.findById(booking.propertyId);
        const owner = await User.findOne({ userId: booking.ownerId });
        const propertyObj = property ? property.toObject() : null;
        if (propertyObj) {
          propertyObj.images = (propertyObj.images || []).map(id => `/api/images/${id}`);
        }
        return {
          ...booking.toObject(),
          property: propertyObj,
          owner: owner ? { name: owner.name, phone: owner.phone, email: owner.email } : null
        };
      })
    );

    return res.status(200).json(populatedBookings);
  } catch (error) {
    console.error("Get Customer Bookings Error:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

export const getOwnerBookingRequests = async (req, res) => {
  try {
    const { ownerId } = req.params;
    const bookings = await Booking.find({ ownerId });

    const populatedBookings = await Promise.all(
      bookings.map(async (booking) => {
        const property = await Property.findById(booking.propertyId);
        const customer = await User.findOne({ userId: booking.customerId });
        const propertyObj = property ? property.toObject() : null;
        if (propertyObj) {
          propertyObj.images = (propertyObj.images || []).map(id => `/api/images/${id}`);
        }
        return {
          ...booking.toObject(),
          property: propertyObj,
          customer: customer ? { name: customer.name, phone: customer.phone, email: customer.email } : null
        };
      })
    );

    return res.status(200).json(populatedBookings);
  } catch (error) {
    console.error("Get Owner Bookings Error:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

export const updateBookingStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const requestingUserId = req.user?.userId;

    if (!['Approved', 'Rejected'].includes(status)) {
      return res.status(400).json({ message: "Invalid status value. Must be Approved or Rejected." });
    }

    const booking = await Booking.findById(id);
    if (!booking) {
      return res.status(404).json({ message: "Booking request not found." });
    }

    if (booking.ownerId !== requestingUserId) {
      return res.status(403).json({ message: "You are not authorized to update this booking." });
    }

    await Booking.findByIdAndUpdate(id, { status });
    const updatedBooking = await Booking.findById(id);

    return res.status(200).json({
      message: `Booking has been ${status.toLowerCase()}!`,
      booking: updatedBooking
    });
  } catch (error) {
    console.error("Update Booking Status Error:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};
