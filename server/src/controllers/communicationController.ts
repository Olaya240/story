import type { RequestHandler } from "express";
import { z } from "zod";
import { prisma } from "../database/prismaClient.js";
import { ApiError } from "../middlewares/error.js";

const managerRoles = ["ADMINISTRATOR", "HR_MANAGER", "DEPARTMENT_MANAGER"] as const;

function getUser(req: Express.Request) {
  if (!req.user) throw new ApiError(401, "Authentication required");
  return req.user;
}

function canViewPost(user: NonNullable<Express.Request["user"]>, post: { status: string; scope: string; targetDepartment: string | null }) {
  if (post.status !== "PUBLISHED") return false;
  if (user.role === "ADMINISTRATOR" || user.role === "HR_MANAGER") return true;
  if (post.scope === "COMPANY") return true;
  return post.scope === "DEPARTMENT" && post.targetDepartment === user.department;
}

/**
 * Write an audit log entry without blocking the business operation.
 * req.user.id is an Employee.id, but AuditLog.userId references the User table.
 * We resolve the correct User.id here and swallow any failure gracefully.
 */
async function writeAuditLog(
  employeeId: string,
  action: string,
  resource: string,
  details?: string
): Promise<void> {
  try {
    const userRow = await prisma.user.findUnique({ where: { employeeId } });
    await prisma.auditLog.create({
      data: {
        action,
        resource,
        userId: userRow?.id ?? null,
        details
      }
    });
  } catch (auditErr) {
    console.error("[AuditLog] Failed to write audit log:", auditErr);
  }
}

// ── Validation Schemas ──────────────────────────────────────────
const postInput = z.object({
  title: z.string().trim().max(200).optional(),
  content: z.string().trim().min(1, "Post content cannot be empty").max(5000),
  scope: z.enum(["COMPANY", "DEPARTMENT"]).default("COMPANY"),
  targetDepartment: z.string().trim().optional().nullable(),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).default("PUBLISHED"),
  pinned: z.boolean().default(false),
  type: z.enum(["POST", "RECOGNITION", "SHOUTOUT"]).default("POST"),
  recognitionBadge: z.string().optional().nullable(),
  recognitionToId: z.string().optional().nullable(),
  attachments: z.array(z.object({
    fileName: z.string(),
    fileUrl: z.string(),
    fileType: z.string(),
    fileSize: z.number().default(0)
  })).optional()
});

const announcementInput = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(200),
  content: z.string().trim().min(1, "Content is required").max(10000),
  summary: z.string().trim().max(500).optional(),
  priority: z.enum(["NORMAL", "IMPORTANT", "CRITICAL"]).default("NORMAL"),
  scope: z.enum(["COMPANY", "DEPARTMENT"]).default("COMPANY"),
  targetDepartment: z.string().trim().optional().nullable(),
  pinned: z.boolean().default(false),
  expiresAt: z.coerce.date().optional().nullable(),
  attachments: z.array(z.object({
    fileName: z.string(),
    fileUrl: z.string(),
    fileType: z.string(),
    fileSize: z.number().default(0)
  })).optional()
});

const reactionInput = z.object({
  type: z.enum(["LIKE", "CELEBRATE", "LOVE", "SUPPORT", "INSIGHTFUL"])
});

const commentInput = z.object({
  content: z.string().trim().min(1, "Comment content cannot be empty").max(1000),
  parentId: z.string().optional().nullable()
});

// ── POSTS CONTROLLER ────────────────────────────────────────────

export const listPosts: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    const scope = typeof req.query.scope === "string" ? req.query.scope : "ALL";
    const department = typeof req.query.department === "string" ? req.query.department : undefined;
    const type = typeof req.query.type === "string" ? req.query.type : undefined;
    const search = typeof req.query.search === "string" ? req.query.search : undefined;
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));

    const where: any = {
      status: "PUBLISHED"
    };

    if (scope === "COMPANY") {
      where.scope = "COMPANY";
    } else if (scope === "DEPARTMENT") {
      where.scope = "DEPARTMENT";
      if (user.role === "EMPLOYEE" || user.role === "DEPARTMENT_MANAGER") {
        where.targetDepartment = user.department;
      } else if (department) {
        where.targetDepartment = department;
      }
    } else {
      if (user.role === "EMPLOYEE" || user.role === "DEPARTMENT_MANAGER") {
        where.OR = [
          { scope: "COMPANY" },
          { scope: "DEPARTMENT", targetDepartment: user.department }
        ];
      }
    }

    if (type) {
      where.type = type;
    }

    if (search && search.trim()) {
      where.AND = [
        ...(where.AND || []),
        {
          OR: [
            { title: { contains: search.trim() } },
            { content: { contains: search.trim() } },
            { author: { name: { contains: search.trim() } } }
          ]
        }
      ];
    }

    const [posts, total] = await Promise.all([
      prisma.post.findMany({
        where,
        include: {
          author: {
            include: { department: true }
          },
          reactions: {
            include: { employee: true }
          },
          comments: {
            where: { parentId: null },
            include: {
              author: { include: { department: true } },
              replies: {
                include: { author: { include: { department: true } } }
              }
            },
            orderBy: { createdAt: "asc" }
          },
          attachments: true
        },
        orderBy: [
          { pinned: "desc" },
          { createdAt: "desc" }
        ],
        skip: (page - 1) * limit,
        take: limit
      }),
      prisma.post.count({ where })
    ]);

    const formattedPosts = posts.map((p) => {
      const reactionCounts = p.reactions.reduce((acc: Record<string, number>, r) => {
        acc[r.type] = (acc[r.type] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      const userReaction = p.reactions.find((r) => r.employeeId === user.id)?.type || null;

      return {
        id: p.id,
        title: p.title,
        content: p.content,
        scope: p.scope,
        targetDepartment: p.targetDepartment,
        status: p.status,
        pinned: p.pinned,
        type: p.type,
        recognitionBadge: p.recognitionBadge,
        recognitionToId: p.recognitionToId,
        author: {
          id: p.author.id,
          name: p.author.name,
          title: p.author.title,
          avatar: p.author.avatar,
          department: p.author.department.name
        },
        reactionCounts,
        totalReactions: p.reactions.length,
        userReaction,
        commentsCount: p.comments.reduce((acc: number, c) => acc + 1 + (c.replies?.length || 0), 0),
        comments: p.comments.map((c) => ({
          id: c.id,
          content: c.content,
          createdAt: c.createdAt.toISOString(),
          author: {
            id: c.author.id,
            name: c.author.name,
            title: c.author.title,
            avatar: c.author.avatar,
            department: c.author.department.name
          },
          replies: c.replies.map((rep) => ({
            id: rep.id,
            content: rep.content,
            createdAt: rep.createdAt.toISOString(),
            author: {
              id: rep.author.id,
              name: rep.author.name,
              title: rep.author.title,
              avatar: rep.author.avatar,
              department: rep.author.department.name
            }
          }))
        })),
        attachments: p.attachments.map((att) => ({
          id: att.id,
          fileName: att.fileName,
          fileUrl: att.fileUrl,
          fileType: att.fileType,
          fileSize: att.fileSize
        })),
        createdAt: p.createdAt.toISOString(),
        updatedAt: p.updatedAt.toISOString()
      };
    });

    res.json({
      data: formattedPosts,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (err) {
    next(err);
  }
};

export const getPost: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    const id = req.params.id as string;

    const p = await prisma.post.findUnique({
      where: { id },
      include: {
        author: { include: { department: true } },
        reactions: { include: { employee: true } },
        comments: {
          where: { parentId: null },
          include: {
            author: { include: { department: true } },
            replies: {
              include: { author: { include: { department: true } } }
            }
          },
          orderBy: { createdAt: "asc" }
        },
        attachments: true
      }
    });

    if (!p || !canViewPost(user, p)) {
      throw new ApiError(404, "Post not found");
    }

    const reactionCounts = p.reactions.reduce((acc: Record<string, number>, r) => {
      acc[r.type] = (acc[r.type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const userReaction = p.reactions.find((r) => r.employeeId === user.id)?.type || null;

    res.json({
      post: {
        id: p.id,
        title: p.title,
        content: p.content,
        scope: p.scope,
        targetDepartment: p.targetDepartment,
        status: p.status,
        pinned: p.pinned,
        type: p.type,
        recognitionBadge: p.recognitionBadge,
        recognitionToId: p.recognitionToId,
        author: {
          id: p.author.id,
          name: p.author.name,
          title: p.author.title,
          avatar: p.author.avatar,
          department: p.author.department.name
        },
        reactionCounts,
        totalReactions: p.reactions.length,
        userReaction,
        comments: p.comments.map((c) => ({
          id: c.id,
          content: c.content,
          createdAt: c.createdAt.toISOString(),
          author: {
            id: c.author.id,
            name: c.author.name,
            title: c.author.title,
            avatar: c.author.avatar,
            department: c.author.department.name
          },
          replies: c.replies.map((rep) => ({
            id: rep.id,
            content: rep.content,
            createdAt: rep.createdAt.toISOString(),
            author: {
              id: rep.author.id,
              name: rep.author.name,
              title: rep.author.title,
              avatar: rep.author.avatar,
              department: rep.author.department.name
            }
          }))
        })),
        attachments: p.attachments,
        createdAt: p.createdAt.toISOString(),
        updatedAt: p.updatedAt.toISOString()
      }
    });
  } catch (err) {
    next(err);
  }
};

export const createPost: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    const body = postInput.parse(req.body);

    if (body.scope === "DEPARTMENT") {
      if (user.role === "EMPLOYEE" || user.role === "DEPARTMENT_MANAGER" || !body.targetDepartment) {
        body.targetDepartment = user.department;
      }
    }

    const post = await prisma.post.create({
      data: {
        title: body.title,
        content: body.content,
        scope: body.scope,
        targetDepartment: body.targetDepartment,
        status: body.status,
        pinned: body.pinned && managerRoles.includes(user.role as any) ? body.pinned : false,
        type: body.type,
        recognitionBadge: body.recognitionBadge,
        recognitionToId: body.recognitionToId,
        authorId: user.id,
        attachments: body.attachments?.length
          ? {
              create: body.attachments.map((att) => ({
                fileName: att.fileName,
                fileUrl: att.fileUrl,
                fileType: att.fileType,
                fileSize: att.fileSize,
                uploadedById: user.id
              }))
            }
          : undefined
      },
      include: {
        author: { include: { department: true } },
        attachments: true
      }
    });

    const mentionRegex = /@(\w+[\s\w]*)/g;
    const mentions = body.content.match(mentionRegex);
    if (mentions && mentions.length > 0) {
      for (const m of mentions.slice(0, 5)) {
        const nameToSearch = m.replace("@", "").trim();
        const mentionedEmp = await prisma.employee.findFirst({
          where: { name: { contains: nameToSearch } },
          include: { user: true }
        });
        if (mentionedEmp && mentionedEmp.user && mentionedEmp.id !== user.id) {
          await prisma.notification.create({
            data: {
              userId: mentionedEmp.user.id,
              type: "Mention",
              title: `${user.name} mentioned you in a post`,
              body: body.content.slice(0, 120),
              link: `/app/news?postId=${post.id}`
            }
          });
        }
      }
    }

    await writeAuditLog(user.id, "CREATE", "COMMUNICATION_POST", post.id);

    res.status(201).json({ post });
  } catch (err) {
    next(err);
  }
};

export const updatePost: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    const id = req.params.id as string;
    const existing = await prisma.post.findUnique({ where: { id } });

    if (!existing) throw new ApiError(404, "Post not found");
    if (existing.authorId !== user.id && !["ADMINISTRATOR", "HR_MANAGER"].includes(user.role)) {
      throw new ApiError(403, "You do not have permission to edit this post");
    }

    const body = postInput.partial().parse(req.body);
    const effectiveScope = body.scope ?? existing.scope;
    const isDepartmentBoundUser = user.role === "EMPLOYEE" || user.role === "DEPARTMENT_MANAGER";
    const effectiveTargetDepartment = effectiveScope === "DEPARTMENT"
      ? (isDepartmentBoundUser ? user.department : (body.targetDepartment ?? existing.targetDepartment))
      : null;

    const updated = await prisma.post.update({
      where: { id },
      data: {
        title: body.title,
        content: body.content,
        scope: body.scope,
        targetDepartment: effectiveTargetDepartment,
        status: body.status,
        pinned: body.pinned !== undefined && managerRoles.includes(user.role as any) ? body.pinned : existing.pinned,
        recognitionBadge: body.recognitionBadge,
        recognitionToId: body.recognitionToId
      },
      include: {
        author: { include: { department: true } },
        attachments: true
      }
    });

    await writeAuditLog(user.id, "UPDATE", "COMMUNICATION_POST", id);

    res.json({ post: updated });
  } catch (err) {
    next(err);
  }
};

export const deletePost: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    const id = req.params.id as string;
    const existing = await prisma.post.findUnique({ where: { id } });

    if (!existing) throw new ApiError(404, "Post not found");
    if (existing.authorId !== user.id && !["ADMINISTRATOR", "HR_MANAGER"].includes(user.role)) {
      throw new ApiError(403, "You do not have permission to delete this post");
    }

    await prisma.post.delete({ where: { id } });

    await writeAuditLog(user.id, "DELETE", "COMMUNICATION_POST", id);

    res.status(204).send();
  } catch (err) {
    next(err);
  }
};

// ── REACTIONS CONTROLLER ────────────────────────────────────────

export const toggleReaction: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    const postId = req.params.id as string;
    const body = reactionInput.parse(req.body);

    const post = await prisma.post.findUnique({
      where: { id: postId },
      include: { author: { include: { user: true } } }
    });
    if (!post || !canViewPost(user, post)) throw new ApiError(404, "Post not found");

    const existingReaction = await prisma.postReaction.findUnique({
      where: {
        postId_employeeId: {
          postId,
          employeeId: user.id
        }
      }
    });

    if (existingReaction) {
      if (existingReaction.type === body.type) {
        await prisma.postReaction.delete({
          where: { id: existingReaction.id }
        });
        res.json({ action: "REMOVED", type: body.type });
        return;
      } else {
        const updated = await prisma.postReaction.update({
          where: { id: existingReaction.id },
          data: { type: body.type }
        });
        res.json({ action: "UPDATED", type: updated.type });
        return;
      }
    }

    const newReaction = await prisma.postReaction.create({
      data: {
        type: body.type,
        postId,
        employeeId: user.id
      }
    });

    if (post.author.user && post.authorId !== user.id) {
      await prisma.notification.create({
        data: {
          userId: post.author.user.id,
          type: "Reaction",
          title: `${user.name} reacted (${body.type.toLowerCase()}) to your post`,
          body: post.content.slice(0, 100),
          link: `/app/news?postId=${postId}`
        }
      });
    }

    res.status(201).json({ action: "ADDED", type: newReaction.type });
  } catch (err) {
    next(err);
  }
};

// ── COMMENTS CONTROLLER ─────────────────────────────────────────

export const addComment: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    const postId = req.params.id as string;
    const body = commentInput.parse(req.body);

    const post = await prisma.post.findUnique({
      where: { id: postId },
      include: { author: { include: { user: true } } }
    });
    if (!post || !canViewPost(user, post)) throw new ApiError(404, "Post not found");

    if (body.parentId) {
      const parentComment = await prisma.postComment.findUnique({
        where: { id: body.parentId }
      });
      if (!parentComment) throw new ApiError(404, "Parent comment not found");
      if (parentComment.parentId) {
        throw new ApiError(400, "Maximum nesting depth is 1 level");
      }
    }

    const comment = await prisma.postComment.create({
      data: {
        content: body.content,
        postId,
        authorId: user.id,
        parentId: body.parentId
      },
      include: {
        author: { include: { department: true } }
      }
    });

    if (post.author.user && post.authorId !== user.id) {
      await prisma.notification.create({
        data: {
          userId: post.author.user.id,
          type: "Comment",
          title: `${user.name} commented on your post`,
          body: body.content.slice(0, 100),
          link: `/app/news?postId=${postId}`
        }
      });
    }

    res.status(201).json({
      comment: {
        id: comment.id,
        content: comment.content,
        parentId: comment.parentId,
        createdAt: comment.createdAt.toISOString(),
        author: {
          id: comment.author.id,
          name: comment.author.name,
          title: comment.author.title,
          avatar: comment.author.avatar,
          department: comment.author.department.name
        },
        replies: []
      }
    });
  } catch (err) {
    next(err);
  }
};

export const updateComment: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    const commentId = req.params.commentId as string;
    const existing = await prisma.postComment.findUnique({ where: { id: commentId } });

    if (!existing) throw new ApiError(404, "Comment not found");
    if (existing.authorId !== user.id && !["ADMINISTRATOR", "HR_MANAGER"].includes(user.role)) {
      throw new ApiError(403, "You do not have permission to edit this comment");
    }

    const { content } = z.object({ content: z.string().trim().min(1) }).parse(req.body);

    const updated = await prisma.postComment.update({
      where: { id: commentId },
      data: { content },
      include: { author: { include: { department: true } } }
    });

    res.json({ comment: updated });
  } catch (err) {
    next(err);
  }
};

export const deleteComment: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    const commentId = req.params.commentId as string;
    const existing = await prisma.postComment.findUnique({ where: { id: commentId } });

    if (!existing) throw new ApiError(404, "Comment not found");
    if (existing.authorId !== user.id && !["ADMINISTRATOR", "HR_MANAGER"].includes(user.role)) {
      throw new ApiError(403, "You do not have permission to delete this comment");
    }

    await prisma.postComment.delete({ where: { id: commentId } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
};

// ── ANNOUNCEMENTS CONTROLLER ────────────────────────────────────

export const listAnnouncements: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    const priority = typeof req.query.priority === "string" ? req.query.priority : undefined;
    const scope = typeof req.query.scope === "string" ? req.query.scope : undefined;
    const requestedStatus = typeof req.query.status === "string" ? req.query.status : "ACTIVE";
    // Employees consume published announcements only; do not let a query parameter expose archived content.
    const status = user.role === "EMPLOYEE" ? "ACTIVE" : requestedStatus;
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));

    const where: any = {
      status
    };

    if (priority) where.priority = priority;

    if (scope === "COMPANY") {
      where.scope = "COMPANY";
    } else if (scope === "DEPARTMENT") {
      where.scope = "DEPARTMENT";
      if (user.role === "EMPLOYEE" || user.role === "DEPARTMENT_MANAGER") {
        where.targetDepartment = user.department;
      }
    } else {
      if (user.role === "EMPLOYEE" || user.role === "DEPARTMENT_MANAGER") {
        where.OR = [
          { scope: "COMPANY" },
          { scope: "DEPARTMENT", targetDepartment: user.department }
        ];
      }
    }

    const [announcements, total] = await Promise.all([
      prisma.announcement.findMany({
        where,
        include: {
          author: { include: { department: true } },
          attachments: true
        },
        orderBy: [
          { pinned: "desc" },
          { createdAt: "desc" }
        ],
        skip: (page - 1) * limit,
        take: limit
      }),
      prisma.announcement.count({ where })
    ]);

    const formatted = announcements.map((a) => ({
      id: a.id,
      title: a.title,
      content: a.content,
      summary: a.summary,
      priority: a.priority,
      scope: a.scope,
      targetDepartment: a.targetDepartment,
      pinned: a.pinned,
      expiresAt: a.expiresAt ? a.expiresAt.toISOString() : null,
      status: a.status,
      author: {
        id: a.author.id,
        name: a.author.name,
        title: a.author.title,
        avatar: a.author.avatar,
        department: a.author.department.name
      },
      attachments: a.attachments,
      createdAt: a.createdAt.toISOString()
    }));

    res.json({
      data: formatted,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (err) {
    next(err);
  }
};

export const createAnnouncement: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);

    if (!["ADMINISTRATOR", "HR_MANAGER", "DEPARTMENT_MANAGER"].includes(user.role)) {
      throw new ApiError(403, "Only managers can publish announcements");
    }

    const body = announcementInput.parse(req.body);

    if (user.role === "DEPARTMENT_MANAGER") {
      body.scope = "DEPARTMENT";
      body.targetDepartment = user.department;
    }

    const announcement = await prisma.announcement.create({
      data: {
        title: body.title,
        content: body.content,
        summary: body.summary || body.content.slice(0, 160),
        priority: body.priority,
        scope: body.scope,
        targetDepartment: body.targetDepartment,
        pinned: body.pinned,
        expiresAt: body.expiresAt,
        authorId: user.id,
        attachments: body.attachments?.length
          ? {
              create: body.attachments.map((att) => ({
                fileName: att.fileName,
                fileUrl: att.fileUrl,
                fileType: att.fileType,
                fileSize: att.fileSize,
                uploadedById: user.id
              }))
            }
          : undefined
      },
      include: {
        author: { include: { department: true } },
        attachments: true
      }
    });

    let targetUsers;
    if (body.scope === "DEPARTMENT" && body.targetDepartment) {
      targetUsers = await prisma.user.findMany({
        where: { employee: { department: { name: body.targetDepartment } } }
      });
    } else {
      targetUsers = await prisma.user.findMany({ take: 100 });
    }

    for (const u of targetUsers) {
      if (u.employeeId !== user.id) {
        await prisma.notification.create({
          data: {
            userId: u.id,
            type: body.priority === "CRITICAL" ? "Alert" : "Announcement",
            title: `[${body.priority}] ${body.title}`,
            body: body.summary || body.content.slice(0, 100),
            link: `/app/news?tab=announcements&id=${announcement.id}`
          }
        });
      }
    }

    await writeAuditLog(user.id, "CREATE", "ANNOUNCEMENT", announcement.id);

    res.status(201).json({ announcement });
  } catch (err) {
    next(err);
  }
};

export const updateAnnouncement: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    const id = req.params.id as string;

    const existing = await prisma.announcement.findUnique({ where: { id } });
    if (!existing) throw new ApiError(404, "Announcement not found");

    if (user.role === "DEPARTMENT_MANAGER" && existing.targetDepartment !== user.department) {
      throw new ApiError(403, "You can only update announcements for your department");
    }
    if (!["ADMINISTRATOR", "HR_MANAGER", "DEPARTMENT_MANAGER"].includes(user.role)) {
      throw new ApiError(403, "Permission denied");
    }

    const body = announcementInput.partial().parse(req.body);

    const updated = await prisma.announcement.update({
      where: { id },
      data: {
        title: body.title,
        content: body.content,
        summary: body.summary,
        priority: body.priority,
        scope: body.scope,
        targetDepartment: body.targetDepartment,
        pinned: body.pinned,
        expiresAt: body.expiresAt
      },
      include: {
        author: { include: { department: true } },
        attachments: true
      }
    });

    await writeAuditLog(user.id, "UPDATE", "ANNOUNCEMENT", id);

    res.json({ announcement: updated });
  } catch (err) {
    next(err);
  }
};

export const deleteAnnouncement: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    const id = req.params.id as string;

    const existing = await prisma.announcement.findUnique({ where: { id } });
    if (!existing) throw new ApiError(404, "Announcement not found");

    if (user.role === "DEPARTMENT_MANAGER" && existing.targetDepartment !== user.department) {
      throw new ApiError(403, "You can only delete announcements for your department");
    }
    if (!["ADMINISTRATOR", "HR_MANAGER", "DEPARTMENT_MANAGER"].includes(user.role)) {
      throw new ApiError(403, "Permission denied");
    }

    await prisma.announcement.delete({ where: { id } });

    await writeAuditLog(user.id, "DELETE", "ANNOUNCEMENT", id);

    res.status(204).send();
  } catch (err) {
    next(err);
  }
};

// ── COMMUNICATION ANALYTICS CONTROLLER ──────────────────────────

export const getCommunicationAnalytics: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    if (!managerRoles.includes(user.role as any)) {
      throw new ApiError(403, "Communication analytics are restricted to managers and HR administrators");
    }

    const [
      totalPosts,
      totalAnnouncements,
      totalReactions,
      totalComments,
      totalRecognitions,
      postsByDept,
      reactionsByType,
      activeEmployees,
      recentAnnouncements
    ] = await Promise.all([
      prisma.post.count({ where: { status: "PUBLISHED" } }),
      prisma.announcement.count({ where: { status: "ACTIVE" } }),
      prisma.postReaction.count(),
      prisma.postComment.count(),
      prisma.recognition.count(),
      prisma.post.findMany({
        select: {
          author: { select: { department: { select: { name: true } } } }
        }
      }),
      prisma.postReaction.groupBy({
        by: ["type"],
        _count: { type: true }
      }),
      prisma.employee.findMany({
        select: {
          id: true,
          name: true,
          avatar: true,
          title: true,
          department: { select: { name: true } },
          _count: {
            select: {
              posts: true,
              postComments: true,
              postReactions: true
            }
          }
        },
        take: 5
      }),
      prisma.announcement.findMany({
        where: { status: "ACTIVE" },
        orderBy: [{ pinned: "desc" }, { createdAt: "desc" }],
        take: 4,
        select: {
          id: true,
          title: true,
          priority: true,
          createdAt: true
        }
      })
    ]);

    const deptMap: Record<string, number> = {};
    postsByDept.forEach((p) => {
      const deptName = p.author?.department?.name || "General";
      deptMap[deptName] = (deptMap[deptName] || 0) + 1;
    });

    const departmentActivity = Object.entries(deptMap).map(([department, count]) => ({
      department,
      posts: count
    }));

    const engagementRate = totalPosts > 0 ? Number(((totalReactions + totalComments) / totalPosts).toFixed(1)) : 0;

    const reactionBreakdown = reactionsByType.map((r) => ({
      type: r.type,
      count: r._count.type
    }));

    const topEmployees = activeEmployees.map((emp) => ({
      id: emp.id,
      name: emp.name,
      avatar: emp.avatar,
      title: emp.title,
      department: emp.department.name,
      activityScore: emp._count.posts * 3 + emp._count.postComments * 2 + emp._count.postReactions
    })).sort((a, b) => b.activityScore - a.activityScore);

    res.json({
      summary: {
        totalPosts,
        totalAnnouncements,
        totalReactions,
        totalComments,
        totalRecognitions,
        engagementRate
      },
      departmentActivity,
      reactionBreakdown,
      topEmployees,
      recentAnnouncements: recentAnnouncements.map((a) => ({
        id: a.id,
        title: a.title,
        priority: a.priority,
        createdAt: a.createdAt.toISOString()
      }))
    });
  } catch (err) {
    next(err);
  }
};
