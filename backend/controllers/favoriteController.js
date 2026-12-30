import Favorite from '../models/Favorite.js';
import Property from '../models/Property.js';

function generateId(prefix) {
  return `${prefix}_${Math.random().toString(36).substr(2, 9)}`;
}

export const addFavorite = async (req, res) => {
  try {
    const { propertyId } = req.body;
    const userId = req.user?.userId;

    if (!userId || !propertyId) {
      return res.status(400).json({ message: "userId and propertyId are required" });
    }

    const existing = await Favorite.findOne({ userId, propertyId });
    if (existing) {
      return res.status(200).json({
        message: "Property already in favorites!",
        favorite: existing
      });
    }

    const favorite = await Favorite.create({
      _id: generateId('f'),
      userId,
      propertyId
    });
    return res.status(201).json({
      message: "Property added to favorites!",
      favorite
    });
  } catch (error) {
    console.error("Add Favorite Error:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

export const removeFavorite = async (req, res) => {
  try {
    const { propertyId } = req.body;
    const userId = req.user?.userId;

    if (!userId || !propertyId) {
      return res.status(400).json({ message: "userId and propertyId are required" });
    }

    await Favorite.deleteOne({ userId, propertyId });
    return res.status(200).json({ message: "Property removed from favorites." });
  } catch (error) {
    console.error("Remove Favorite Error:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

export const getFavorites = async (req, res) => {
  try {
    const { userId } = req.params;
    const favorites = await Favorite.find({ userId });

    const populatedFavorites = await Promise.all(
      favorites.map(async (fav) => {
        const property = await Property.findById(fav.propertyId);
        const propertyObj = property ? property.toObject() : null;
        if (propertyObj) {
          propertyObj.images = (propertyObj.images || []).map(id => `/api/images/${id}`);
        }
        return {
          ...fav.toObject(),
          property: propertyObj
        };
      })
    );

    const validFavorites = populatedFavorites.filter(fav => fav.property !== null);

    return res.status(200).json(validFavorites);
  } catch (error) {
    console.error("Get Favorites Error:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};
