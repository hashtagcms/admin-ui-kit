import { describe, it, expect } from 'vitest';
import { resolveRunMode, queueStatus } from '@hashtagcms/helpers/run-mode';

describe('run mode (copy screens)', () => {
    const worker = { connection: 'database', real_queue: true, worker_running: true, worker_last_seen: 3 };
    const noWorker = { ...worker, worker_running: false };
    const sync = { connection: 'sync', real_queue: false, worker_running: false };

    it('uses the queue only with a running worker and not "now"', () => {
        expect(resolveRunMode(worker, 'auto')).toBe('queue');
        expect(resolveRunMode(worker, 'queue')).toBe('queue');
        expect(resolveRunMode(worker, 'now')).toBe('now');
        expect(resolveRunMode(noWorker, 'queue')).toBe('now');
        expect(resolveRunMode(sync, 'auto')).toBe('now');
        expect(resolveRunMode(null, 'auto')).toBe('now');
    });

    it('describes the queue', () => {
        expect(queueStatus(worker, 'clone').tone).toBe('ok');
        expect(queueStatus(noWorker, 'clone').text).toContain('php artisan queue:work');
        expect(queueStatus(sync, 'copy').text).toContain('no queue');
        expect(queueStatus(null, 'copy').text).toBe('');
    });
});
