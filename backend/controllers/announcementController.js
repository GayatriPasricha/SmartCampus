const Announcement = require('../models/Announcement');

const { ROLES } = require('../models/User');

const getAudienceFilter = (role) => {
  if (role === ROLES.TEACHER) {
    return { targetAudience: { $in: ['ALL', 'TEACHER'] } };
  }
  if (role === ROLES.STUDENT) {
    return { targetAudience: { $in: ['ALL', 'STUDENT'] } };
  }
  return {};
};

// GET /api/announcements
const getAnnouncements = async (req, res, next) => {
  try {
    const { priority, search } = req.query;
    const filter = {
      ...getAudienceFilter(req.user.role),
    };

    if (priority) filter.priority = priority;
    if (search) {
      filter.$or = [
        { title: { $regex: search.trim(), $options: 'i' } },
        { description: { $regex: search.trim(), $options: 'i' } },
      ];
    }

    const announcements = await Announcement.find(filter)
      .populate('author', 'name role')
      .sort({ isPinned: -1, publishedAt: -1 });

    res.status(200).json({
      success: true,
      count: announcements.length,
      data: announcements,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/announcements/:id
const getAnnouncementById = async (req, res, next) => {
  try {
    const announcement = await Announcement.findOne({
      _id: req.params.id,
      ...getAudienceFilter(req.user.role),
    }).populate('author', 'name role');

    if (!announcement) {
      return res.status(404).json({
        success: false,
        message: 'Announcement not found.',
      });
    }

    res.status(200).json({
      success: true,
      data: announcement,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAnnouncements, getAnnouncementById };
