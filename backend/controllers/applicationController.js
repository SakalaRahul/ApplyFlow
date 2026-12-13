
import mongoose from 'mongoose';
import JobApplication from '../models/JobApplication.js';

const editableFields = [
  'company',
  'position',
  'location',
  'status',
  'jobType',
  'salary',
  'jobUrl',
  'appliedDate',
  'notes',
];

const publicApplication = (application) => ({
  id: application._id.toString(),
  company: application.company,
  position: application.position,
  location: application.location,
  status: application.status,
  jobType: application.jobType,
  salary: application.salary,
  jobUrl: application.jobUrl,
  appliedDate: application.appliedDate,
  notes: application.notes,
  createdAt: application.createdAt,
  updatedAt: application.updatedAt,
});

const sendNotFound = (res) =>
  res.status(404).json({ success: false, message: 'Job application not found.' });

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const createApplication = async (req, res) => {
  const values = Object.fromEntries(
    editableFields
      .filter((field) => req.body[field] !== undefined)
      .map((field) => [field, req.body[field]]),
  );

  const application = await JobApplication.create({
    ...values,
    user: req.userId,
  });

  return res.status(201).json({
    success: true,
    application: publicApplication(application),
  });
};

export const listApplications = async (req, res) => {
  const page = Number(req.query.page || 1);
  const limit = Number(req.query.limit || 10);
  const filter = { user: req.userId };

  if (req.query.status) filter.status = req.query.status;

  if (req.query.search) {
    const pattern = new RegExp(escapeRegex(req.query.search), 'i');
    filter.$or = [{ company: pattern }, { position: pattern }];
  }

  const direction = req.query.sort === 'asc' ? 1 : -1;
  const sort = { appliedDate: direction, _id: direction };

  const [applications, total] = await Promise.all([
    JobApplication.find(filter)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit),
    JobApplication.countDocuments(filter),
  ]);

  return res.status(200).json({
    success: true,
    applications: applications.map(publicApplication),
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
};

export const getApplication = async (req, res) => {
  const application = await JobApplication.findOne({
    _id: req.params.id,
    user: req.userId,
  });

  if (!application) return sendNotFound(res);

  return res.status(200).json({
    success: true,
    application: publicApplication(application),
  });
};

export const updateApplication = async (req, res) => {
  const values = Object.fromEntries(
    editableFields
      .filter(
        (field) =>
          field === 'company' ||
          field === 'position' ||
          req.body[field] !== undefined,
      )
      .map((field) => [field, req.body[field] ?? undefined]),
  );

  delete values.appliedDate;

  if (Object.hasOwn(req.body, 'appliedDate')) {
    values.appliedDate = req.body.appliedDate;
  }

  if (!Object.hasOwn(req.body, 'status')) {
    values.status = 'Applied';
  }

  const application = await JobApplication.findOneAndUpdate(
    { _id: req.params.id, user: req.userId },
    {
      $set: values,
      $unset: Object.fromEntries(
        editableFields
          .filter(
            (field) =>
              !['company', 'position', 'status', 'appliedDate'].includes(field) &&
              req.body[field] === undefined,
          )
          .map((field) => [field, 1]),
      ),
    },
    {
      returnDocument: 'after',
      runValidators: true,
      context: 'query',
    },
  );

  if (!application) return sendNotFound(res);

  return res.status(200).json({
    success: true,
    application: publicApplication(application),
  });
};

export const deleteApplication = async (req, res) => {
  const application = await JobApplication.findOneAndDelete({
    _id: req.params.id,
    user: req.userId,
  });

  if (!application) return sendNotFound(res);

  return res.status(200).json({
    success: true,
    message: 'Job application deleted.',
  });
};

export const isValidObjectId = (value) =>
  mongoose.isObjectIdOrHexString(value);
