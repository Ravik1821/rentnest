import Report from '../models/Report.js';
import { buildReportView, loadReportContext } from '../services/reportView.js';

// Reporter-facing report endpoints. A customer/owner can only ever reach their
// own reports: the query is always scoped to req.user.userId, which the auth
// middleware derives from the bearer token. Nothing about the reporter or the
// reported user is taken from the request body or URL.
const isReportParticipant = (user) => user.role === 'Customer' || user.role === 'Owner';

export const getMyReports = async (req, res) => {
  try {
    const user = req.user;

    if (!isReportParticipant(user)) {
      return res.status(403).json({ message: 'Reports are available for customers and owners.' });
    }

    const reports = await Report.find({ reporterId: user.userId }).sort({ createdAt: -1 });
    const { users, properties } = await loadReportContext(reports);

    const payload = reports.map(report => buildReportView(report, {
      users,
      property: properties.get(report.propertyId)
    }));

    return res.status(200).json(payload);
  } catch (error) {
    console.error('Get My Reports Error:', error);
    return res.status(500).json({ message: 'Internal Server Error' });
  }
};

export const getMyReport = async (req, res) => {
  try {
    const user = req.user;
    const { id } = req.params;

    if (!isReportParticipant(user)) {
      return res.status(403).json({ message: 'Reports are available for customers and owners.' });
    }

    const report = await Report.findOne({ _id: id, reporterId: user.userId });
    if (!report) {
      // Another user's report id is indistinguishable from a missing one.
      return res.status(404).json({ message: 'Report not found.' });
    }

    const { users, properties } = await loadReportContext([report]);

    return res.status(200).json(buildReportView(report, {
      users,
      property: properties.get(report.propertyId)
    }));
  } catch (error) {
    console.error('Get My Report Error:', error);
    return res.status(500).json({ message: 'Internal Server Error' });
  }
};
