export class JobQueue {
    private concurrency: number;
    private activeJobs: number;
    private queue: (() => void)[];

    constructor(concurrency: number) {
        this.concurrency = concurrency;
        this.activeJobs = 0;
        this.queue = [];
    }

    public enqueue<T>(task: () => Promise<T>): Promise<T> {
        return new Promise<T>((resolve, reject) => {
            const wrappedTask = async () => {
                this.activeJobs++;
                try {
                    const result = await task();
                    resolve(result);
                } catch (error) {
                    reject(error);
                } finally {
                    this.activeJobs--;
                    this.processQueue();
                }
            };

            if (this.activeJobs < this.concurrency) {
                wrappedTask();
            } else {
                this.queue.push(wrappedTask);
            }
        });
    }

    private processQueue() {
        if (this.activeJobs < this.concurrency && this.queue.length > 0) {
            const nextJob = this.queue.shift();
            if (nextJob) {
                nextJob();
            }
        }
    }
}

// Global Wandbox queue with max 5 concurrent executions 
// (can be increased slightly, but 5 ensures we don't trigger hard limits easily across multiple 5-10 test case loops)
export const executionQueue = new JobQueue(5);
