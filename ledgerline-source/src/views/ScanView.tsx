import { useCallback, useEffect, useRef, useState } from 'react';
import { fingerprint, ocrImage, receiptSignature } from '../lib/ocr';
import { pct, usd } from '../lib/format';
import type { ParsedReceipt, Receipt } from '../lib/types';
import { emptyReceipt, uid } from '../lib/types';
import { CameraIcon, UploadIcon } from '../components/icons';
import { ReceiptEditor, type ReceiptDraft } from '../components/ReceiptEditor';
import { DEMO_TOTAL_LIMIT, DEMO_UPLOAD_LIMIT, type DemoQuota } from '../lib/demoQuota';

type JobStatus = 'queued' | 'running' | 'ready' | 'saved' | 'duplicate' | 'error';

type Job = {
  id: string;
  file: File;
  name: string;
  size: number;
  preview: string;
  status: JobStatus;
  progress: number;
  text: string;
  parsed: ParsedReceipt | null;
  error?: string;
};

const STATUS_LABEL: Record<JobStatus, string> = {
  queued: 'in queue',
  running: 'reading',
  ready: 'needs review',
  saved: 'saved',
  duplicate: 'already scanned',
  error: 'failed',
};

const formatSize = (bytes: number) =>
  bytes > 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;

export function ScanView({
  receipts,
  onAdd,
  quota,
  reserve,
  onShowStats,
  onBusyChange,
}: {
  receipts: Receipt[];
  onAdd: (receipt: Receipt) => void;
  quota: DemoQuota;
  reserve: (requested: number, upload: boolean) => number;
  onShowStats: () => void;
  onBusyChange: (busy: boolean) => void;
}) {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [dragging, setDragging] = useState(false);
  const [reviewId, setReviewId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const fileInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);
  const queueRef = useRef<Job[]>([]);
  const running = useRef(false);
  const seenFingerprints = useRef<Set<string>>(new Set());
  const seenSignatures = useRef<Set<string>>(new Set());
  const receiptsRef = useRef(receipts);
  receiptsRef.current = receipts;

  useEffect(() => {
    for (const receipt of receipts) {
      if (receipt.rawText) seenFingerprints.current.add(fingerprint(receipt.rawText));
      seenSignatures.current.add(receiptSignature(receipt));
    }
  }, [receipts]);

  const updateJob = useCallback((id: string, changes: Partial<Job>) => {
    setJobs((current) =>
      current.map((job) => (job.id === id ? { ...job, ...changes } : job)),
    );
  }, []);

  const processJob = useCallback(
    async (job: Job) => {
      updateJob(job.id, { status: 'running', progress: 0.04 });
      try {
        const result = await ocrImage(job.file, (ratio: number) => {
          updateJob(job.id, { progress: 0.05 + ratio * 0.9 });
        });
        const key = fingerprint(result.text);
        const signature = receiptSignature(result.parsed);
        const alreadyKnown =
          seenFingerprints.current.has(key) ||
          seenSignatures.current.has(signature) ||
          receiptsRef.current.some(
            (receipt) =>
              (receipt.rawText && fingerprint(receipt.rawText) === key) ||
              receiptSignature(receipt) === signature,
          );
        seenFingerprints.current.add(key);
        seenSignatures.current.add(signature);

        if (alreadyKnown) {
          updateJob(job.id, {
            status: 'duplicate',
            progress: 1,
            text: result.text,
            parsed: result.parsed,
          });
          return;
        }

        updateJob(job.id, {
          status: 'ready',
          progress: 1,
          text: result.text,
          parsed: result.parsed,
        });
      } catch (error) {
        updateJob(job.id, {
          status: 'error',
          progress: 1,
          error:
            error instanceof Error
              ? error.message
              : 'This file could not be read as an image.',
        });
      }
    },
    [updateJob],
  );

  const runQueue = useCallback(async () => {
    if (running.current) return;
    running.current = true;
    try {
      while (queueRef.current.length > 0) {
        const batch = queueRef.current.splice(0, 2);
        await Promise.all(batch.map(processJob));
      }
    } finally {
      running.current = false;
    }
  }, [processJob]);

  const addFiles = useCallback(
    (files: FileList | File[], upload = true) => {
      const images = Array.from(files).filter(
        (file) => file.type.startsWith('image/') || /\.(jpe?g|png|webp|bmp)$/i.test(file.name),
      );
      if (images.length === 0) {
        setNotice('Those files are not images. Add JPG, PNG or WebP photos and scans.');
        return;
      }
      const allowed = reserve(images.length, upload);
      if (!allowed) { setNotice(upload && quota.uploads >= DEMO_UPLOAD_LIMIT ? 'Upload limit reached. You can still use the example until the total scan limit is reached.' : 'Demo limit reached. Show stats to see your results.'); return; }
      setNotice(allowed < images.length ? `Only ${allowed} image(s) fit within the demo limits.` : null);
      const fresh: Job[] = images.slice(0, allowed).map((file) => ({
        id: uid(),
        file,
        name: file.name || 'receipt photo',
        size: file.size,
        preview: URL.createObjectURL(file),
        status: 'queued',
        progress: 0,
        text: '',
        parsed: null,
      }));
      setJobs((current) => [...current, ...fresh]);
      queueRef.current.push(...fresh);
      void runQueue();
    },
    [runQueue, reserve, quota.uploads],
  );

  const scanExample = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 1100;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#111'; ctx.font = '42px monospace';
    ['RECEIPT EXCERPT', '', 'McDonalds', '11/22/2026', '', '1 M Premium Roast    2.39', '  ADD 4 Cream', '  ADD 5 Sugar', '', 'Subtotal             2.39', 'Tax                  0.15', 'Total                2.54'].forEach((line, index) => ctx.fillText(line, 65, 100 + index * 70));
    canvas.toBlob((blob) => { if (blob) addFiles([new File([blob], 'receipt-example.png', { type: 'image/png' })], false); }, 'image/png');
  };

  // Open the editor for the next receipt that finished reading.
  useEffect(() => {
    if (reviewId) return;
    const next = jobs.find((job) => job.status === 'ready');
    if (next) setReviewId(next.id);
  }, [jobs, reviewId]);

  const reviewJob = jobs.find((job) => job.id === reviewId) ?? null;

  const draft: ReceiptDraft | null = reviewJob
    ? {
        ...emptyReceipt(),
        ...(reviewJob.parsed ?? {}),
        items: (reviewJob.parsed?.items ?? []).map((item) => ({
          id: uid(),
          name: item.name,
          qty: item.qty,
          price: item.price,
        })),
        total: reviewJob.parsed?.total ?? 0,
        confidence: reviewJob.parsed?.confidence ?? 0,
        rawText: reviewJob.text,
        source: 'ocr',
      }
    : null;

  const saveReview = (value: ReceiptDraft) => {
    if (!reviewJob) return;
    seenSignatures.current.add(receiptSignature(value));
    if (value.rawText) seenFingerprints.current.add(fingerprint(value.rawText));
    onAdd({ ...value, id: uid(), createdAt: new Date().toISOString() });
    updateJob(reviewJob.id, { status: 'saved' });
    setReviewId(null);
  };

  const discardReview = () => {
    if (!reviewJob) return;
    // Nothing was saved, so let the same receipt be scanned again this session.
    if (reviewJob.parsed) seenSignatures.current.delete(receiptSignature(reviewJob.parsed));
    if (reviewJob.text) seenFingerprints.current.delete(fingerprint(reviewJob.text));
    updateJob(reviewJob.id, { status: 'error', error: 'Discarded before saving' });
    setReviewId(null);
  };

  const counts = {
    scanned: jobs.length,
    waiting: jobs.filter((job) => job.status === 'queued' || job.status === 'running').length,
    ready: jobs.filter((job) => job.status === 'ready').length,
    saved: jobs.filter((job) => job.status === 'saved').length,
    flagged: jobs.filter((job) => job.status === 'duplicate' || job.status === 'error').length,
  };
  const busy = counts.waiting > 0 || counts.ready > 0;
  useEffect(() => { onBusyChange(busy); return () => onBusyChange(false); }, [busy, onBusyChange]);

  const knownCustomers = [...new Set(receipts.map((receipt) => receipt.customer).filter(Boolean))];
  const knownLocations = [...new Set(receipts.map((receipt) => receipt.location))];

  return (
    <div className="grid cols-wide">
      <div className="stack">
        <div
          className={`dropzone${dragging ? ' is-dragging' : ''}`}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            addFiles(event.dataTransfer.files);
          }}
        >
          <UploadIcon />
          <h2>{quota.total >= DEMO_TOTAL_LIMIT ? 'Demo limit reached' : 'Try the receipt scanner'}</h2>
          <p role="status"><strong>{quota.total} / {DEMO_TOTAL_LIMIT} scans used · {quota.uploads} / {DEMO_UPLOAD_LIMIT} uploads used</strong></p>
          <p>
            Images are processed in your browser. The scanner downloads OCR software and language data
            from third-party servers when needed; receipt images are not sent to those servers.
          </p>
          <div className="dropzone-actions">
            <button className="btn btn-primary" disabled={quota.total >= DEMO_TOTAL_LIMIT || quota.uploads >= DEMO_UPLOAD_LIMIT} onClick={() => fileInput.current?.click()}>
              Choose photos
            </button>
            <button className="btn" disabled={quota.total >= DEMO_TOTAL_LIMIT || quota.uploads >= DEMO_UPLOAD_LIMIT} onClick={() => cameraInput.current?.click()}>
              <CameraIcon className="" /> Take a photo
            </button>
            <button className="btn" disabled={quota.total >= DEMO_TOTAL_LIMIT} onClick={scanExample}>Scan example receipt</button>
            <button className="btn" disabled={busy} onClick={onShowStats}>Show stats</button>
          </div>
          <p className="note">The example is a privacy-safe transcription of a real receipt; payment and identifying details are omitted.</p>
          {busy && <p className="note">Finish reviewing the queue to see your stats.</p>}
          <p className="note">JPG, PNG or WebP · long receipts read best photographed flat</p>
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            multiple
            onChange={(event) => {
              if (event.target.files) addFiles(event.target.files);
              event.target.value = '';
            }}
          />
          <input
            ref={cameraInput}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={(event) => {
              if (event.target.files) addFiles(event.target.files);
              event.target.value = '';
            }}
          />
        </div>

        {notice ? <div className="alert">{notice}</div> : null}

        {jobs.length > 0 ? (
          <section className="panel">
            <div className="panel-head">
              <h2>Reading queue</h2>
              <button
                className="btn btn-sm btn-ghost"
                onClick={() => {
                  setJobs((current) =>
                    current.filter(
                      (job) => job.status === 'ready' || job.status === 'queued' || job.status === 'running',
                    ),
                  );
                  setNotice(null);
                }}
              >
                Clear finished
              </button>
            </div>
            <div className="queue">
              {[...jobs].reverse().map((job) => (
                <div className="queue-row" key={job.id}>
                  <div className="queue-thumb">
                    <img src={job.preview} alt="" />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div className="queue-name">{job.name}</div>
                    <div className="queue-meta">
                      <span className={`status-dot ${job.status}`} />
                      <span>{STATUS_LABEL[job.status]}</span>
                      <span>· {formatSize(job.size)}</span>
                      {job.status === 'running' ? (
                        <span>· {pct(job.progress * 0.95)}</span>
                      ) : null}
                      {job.status === 'ready' && job.parsed ? (
                        <span>· {usd(job.parsed.total ?? 0)} · {job.parsed.items.length} items</span>
                      ) : null}
                    </div>
                    {job.status === 'running' ? (
                      <div className="progress">
                        <span style={{ width: `${Math.max(4, job.progress * 100)}%` }} />
                      </div>
                    ) : null}
                    {job.error ? <div className="queue-meta">{job.error}</div> : null}
                  </div>
                  {job.status === 'ready' ? (
                    <button className="btn btn-sm" onClick={() => setReviewId(job.id)}>
                      Review
                    </button>
                  ) : (
                    <span />
                  )}
                </div>
              ))}
            </div>
          </section>
        ) : null}

        <p className="note">
          Tip: if the same receipt is photographed twice, the second copy is recognised as a
          duplicate instead of being counted twice.
        </p>
      </div>

      <div className="stack">
        <section className="panel">
          <div className="panel-head">
            <h2>This session</h2>
          </div>
          <div className="ledger-totals">
            <div>
              <span>Receipts loaded</span>
              <b>{counts.scanned}</b>
            </div>
            <div>
              <span>Still reading</span>
              <b>{counts.waiting}</b>
            </div>
            <div>
              <span>Awaiting review</span>
              <b>{counts.ready}</b>
            </div>
            <div>
              <span>Saved to analytics</span>
              <b>{counts.saved}</b>
            </div>
            <div>
              <span>Duplicates &amp; failures</span>
              <b>{counts.flagged}</b>
            </div>
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>What gets read</h2>
          </div>
          <ul className="hint-list">
            <li>
              <b>01</b>
              <span>
                <strong>Merchant and store location</strong> from the header block — this drives
                the local item rankings.
              </span>
            </li>
            <li>
              <b>02</b>
              <span>
                <strong>Customer</strong> when a receipt prints a name or member field. Otherwise
                assign it in the review step.
              </span>
            </li>
            <li>
              <b>03</b>
              <span>
                <strong>Line items, tax and total.</strong> Every field is editable before it is
                saved.
              </span>
            </li>
          </ul>
          <p className="note" style={{ marginTop: 12 }}>
            Results are stored in this browser. Scan attempts, including failed and duplicate scans, count toward the demo limit.
          </p>
        </section>
      </div>

      {reviewJob && draft ? (
        <ReceiptEditor
          draft={draft}
          title="Check the read"
          subtitle={`${reviewJob.name} · OCR confidence ${Math.round(draft.confidence * 100)}%`}
          saveLabel="Save receipt"
          knownCustomers={knownCustomers}
          knownLocations={knownLocations}
          onSave={saveReview}
          onCancel={discardReview}
        />
      ) : null}
    </div>
  );
}
