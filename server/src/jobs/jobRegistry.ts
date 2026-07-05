export type JobHandler = () => Promise<void>;

class JobRegistry {
  private readonly jobs = new Map<string, JobHandler>();

  register(name: string, handler: JobHandler) {
    if (this.jobs.has(name)) {
      throw new Error(`Job already registered: ${name}`);
    }
    this.jobs.set(name, handler);
  }

  async run(name: string) {
    const job = this.jobs.get(name);
    if (!job) {
      throw new Error(`Job not registered: ${name}`);
    }
    await job();
  }

  list() {
    return [...this.jobs.keys()];
  }
}

export const jobRegistry = new JobRegistry();
