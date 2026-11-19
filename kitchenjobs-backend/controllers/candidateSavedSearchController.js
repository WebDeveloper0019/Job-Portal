import CandidateSavedSearch from "../models/CandidateSavedSearch.js";
import ApiError from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  normalizeSavedSearchName,
  normalizeSavedSearchPath,
} from "../utils/candidateSavedSearch.js";

const MAX_SAVED_SEARCHES = 20;

const formatSavedSearch = (search) => ({
  id: search._id,
  name: search.name,
  opportunityType: search.opportunityType,
  path: search.path,
  createdAt: search.createdAt,
});

export const getCandidateSavedSearches = asyncHandler(async (req, res) => {
  const searches = await CandidateSavedSearch.find({ candidateUser: req.user._id })
    .sort({ createdAt: -1 })
    .limit(MAX_SAVED_SEARCHES)
    .lean();

  res.status(200).json({
    success: true,
    data: { searches: searches.map(formatSavedSearch), limit: MAX_SAVED_SEARCHES },
  });
});

export const saveCandidateSearch = asyncHandler(async (req, res) => {
  const { path, opportunityType } = normalizeSavedSearchPath(req.body?.path);
  const name = normalizeSavedSearchName(req.body?.name, opportunityType);
  const existing = await CandidateSavedSearch.findOne({
    candidateUser: req.user._id,
    path,
  });

  if (existing) {
    existing.name = name;
    await existing.save();
    return res.status(200).json({
      success: true,
      message: "Saved search updated.",
      data: { search: formatSavedSearch(existing), alreadySaved: true },
    });
  }

  const count = await CandidateSavedSearch.countDocuments({
    candidateUser: req.user._id,
  });
  if (count >= MAX_SAVED_SEARCHES) {
    throw new ApiError(
      409,
      `You can save up to ${MAX_SAVED_SEARCHES} searches. Remove one before saving another.`
    );
  }

  const search = await CandidateSavedSearch.create({
    candidateUser: req.user._id,
    name,
    opportunityType,
    path,
  });

  res.status(201).json({
    success: true,
    message: "Search saved.",
    data: { search: formatSavedSearch(search), alreadySaved: false },
  });
});

export const deleteCandidateSavedSearch = asyncHandler(async (req, res) => {
  const result = await CandidateSavedSearch.deleteOne({
    _id: req.params.searchId,
    candidateUser: req.user._id,
  });
  if (!result.deletedCount) {
    throw new ApiError(404, "Saved search not found or already removed.");
  }

  res.status(200).json({ success: true, message: "Saved search removed." });
});
