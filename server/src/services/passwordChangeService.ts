export type PasswordChangeTransaction = {
  user: {
    update(args: {
      where: { id: string };
      data: { passwordHash: string; tokenVersion: { increment: number } };
    }): Promise<unknown>;
  };
  auditLog: {
    create(args: {
      data: { action: string; resource: string; details: string; userId: string };
    }): Promise<unknown>;
  };
};

export const updatePasswordAndRevokeSessions = async (
  tx: PasswordChangeTransaction,
  user: { id: string; email: string },
  passwordHash: string
) => {
  await tx.user.update({
    where: { id: user.id },
    data: { passwordHash, tokenVersion: { increment: 1 } }
  });

  await tx.auditLog.create({
    data: {
      action: "PASSWORD_CHANGE",
      resource: "User",
      details: `User ${user.email} changed password via account settings`,
      userId: user.id
    }
  });
};
