import { Router } from "express";
import * as bookmarkController from "../controllers/bookmarks/bookmark.controller";
import { requireAuth } from "../middleware/auth.middleware";

const router = Router();

router.use(requireAuth);
router.post("/:eventId", bookmarkController.createBookmark);
router.delete("/:eventId", bookmarkController.deleteBookmark);
router.get("/me", bookmarkController.getMyBookmarks);
router.get("/:eventId/status", bookmarkController.getBookmarkStatus);

export default router;
