import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowDown, ArrowUpRight, Check, ChevronDown, Download, FileUp, Gauge, ImageOff, Layers3, RotateCcw } from 'lucide-react';
import './style.css';

const benchmarkSources = [
  ['cpu_numpy', 'CPU · NumPy'],
  ['pytorch_gpu_including_h2d', 'PyTorch · GPU + H2D'],
  ['custom_cuda_including_h2d', 'CuPy · RawKernel + H2D']
];

function dateLabel(value) {
  if (!value) return 'Date not reported';
  const [year, month, day] = value.split('T')[0].split('-').map(Number);
  return year && month && day ? new Date(year, month - 1, day).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : value;
}

function sparklineCoordinates(entries, field) {
  const values = entries.map(entry => Number(entry[field])).filter(Number.isFinite);
  if (values.length < 2) return [];
  const low = Math.min(...values), high = Math.max(...values), span = high - low || 1;
  return entries.map((entry, index) => {
    const value = Number(entry[field]);
    const x = 4 + index * 92 / (entries.length - 1);
    const y = 36 - ((value - low) / span) * 28;
    return [x, y];
  });
}

function HistoryChart({ entries, field, label }) {
  const values = entries.map(entry => Number(entry[field])).filter(Number.isFinite);
  const points = sparklineCoordinates(entries, field);
  const latest = values.at(-1);
  const peak = field === 'validation_map50' && values.length ? Math.max(...values) : null;
  return <div className="history-chart"><div><span>{label}</span><b>{latest != null ? (field === 'mean_training_loss' ? latest.toFixed(3) : `${(latest * 100).toFixed(1)}%`) : 'Unavailable'}</b></div>{points.length>1?<svg viewBox="0 0 100 42" role="img" aria-label={`${label} across ${entries.length} epochs`} preserveAspectRatio="none"><polyline points={points.map(point=>point.join(',')).join(' ')}/>{points.map(([cx,cy],index)=><circle key={entries[index].epoch} cx={cx} cy={cy} r="1.5"/>)}</svg>:<p>No recorded history values in this report.</p>}<small>{field==='mean_training_loss'?'Epoch 1 → 8 · training split':`Epoch 1 → 8 · peak ${peak != null ? `${(peak*100).toFixed(1)}%` : 'unavailable'}`}</small></div>;
}

function App() {
  const [baselineReport, setBaselineReport] = useState(null);
  const [report, setReport] = useState(null);
  const [improvedReport, setImprovedReport] = useState(null);
  const [benchmark, setBenchmark] = useState(null);
  const [fileName, setFileName] = useState('Bundled Kaggle report');
  const [benchmarkMetric, setBenchmarkMetric] = useState('median_ms');
  const [exampleImages, setExampleImages] = useState({});
  const [activeExampleId, setActiveExampleId] = useState('');
  const [viewerLayer, setViewerLayer] = useState('prediction');
  const [message, setMessage] = useState('');
  const [exampleUploadStatus, setExampleUploadStatus] = useState('');
  const [query, setQuery] = useState('');
  const [matchFilter, setMatchFilter] = useState('all');
  const [classFilter, setClassFilter] = useState('all');
  const [recordPage, setRecordPage] = useState(0);
  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/roadwatch-baseline.json').then(response => { if (!response.ok) throw new Error('Baseline report unavailable'); return response.json(); }),
      fetch('/roadwatch-report.json').then(response => { if (!response.ok) throw new Error('Full report unavailable'); return response.json(); }),
      fetch('/preprocess_benchmark.json').then(response => { if (!response.ok) throw new Error('Benchmark report unavailable'); return response.json(); })
    ]).then(([baselineData, improvedData, benchmarkData]) => {
      if (!active) return;
      setBaselineReport(baselineData);
      setImprovedReport(improvedData);
      setReport(improvedData);
      setBenchmark(benchmarkData);
    }).catch(error => { if (active) setMessage(`Could not load bundled project data: ${error.message}`); });
    return () => { active = false; };
  }, []);
  useEffect(() => () => Object.values(exampleImages).forEach(URL.revokeObjectURL), [exampleImages]);
  const rows = report?.items || [];
  const baselineMetrics = baselineReport?.metrics;
  const improvedMetrics = improvedReport?.metrics;
  const f1 = baselineMetrics?.precision && baselineMetrics?.recall
    ? 2 * baselineMetrics.precision * baselineMetrics.recall / (baselineMetrics.precision + baselineMetrics.recall) : null;
  const improvedF1 = improvedMetrics?.precision && improvedMetrics?.recall
    ? 2 * improvedMetrics.precision * improvedMetrics.recall / (improvedMetrics.precision + improvedMetrics.recall) : null;
  const examples = improvedReport?.examples || [];
  const trainingHistory = improvedReport?.summary?.training_history || [];
  const activeExample = examples.find(example => example.id === activeExampleId) || examples[0];
  const activeImageName = activeExample?.[viewerLayer];
  const activeImageUrl = activeImageName ? (exampleImages[activeImageName] || activeExample?.web_assets?.[viewerLayer]) : null;
  const benchmarkRows = benchmarkSources.map(([id, name]) => ({ id, name, ...benchmark?.measurements?.[id] })).filter(row => row.median_ms != null);
  const values = benchmarkRows.map(row => row[benchmarkMetric]);
  const maxValue = Math.max(...values);
  const chartLabel = benchmarkMetric === 'median_ms' ? 'Median latency · ms' : benchmarkMetric === 'p90_ms' ? '90th percentile latency · ms' : 'Throughput · images/s';
  const chartValue = row => benchmarkMetric === 'images_per_second' ? `${Math.round(row[benchmarkMetric]).toLocaleString()} img/s` : `${row[benchmarkMetric].toFixed(2)} ms`;
  const visibleRows = useMemo(() => rows.filter(row => {
    const searchMatch = `${row.type || row.class || ''} ${row.code || ''} ${row.id || ''} ${row.image || ''}`.toLowerCase().includes(query.toLowerCase());
    const statusMatch = matchFilter === 'all' || row.match_status === matchFilter;
    const classMatch = classFilter === 'all' || row.code === classFilter;
    return searchMatch && statusMatch && classMatch;
  }), [rows, query, matchFilter, classFilter]);
  const pageSize = 30;
  const pageCount = Math.max(1, Math.ceil(visibleRows.length / pageSize));
  const pageRows = visibleRows.slice(recordPage * pageSize, (recordPage + 1) * pageSize);

  if (!report || !baselineReport || !improvedReport || !benchmark) return <main className="load-state"><span className="kicker">ROADWATCH / REPORT DATA</span><h1>Loading the saved run artifacts.</h1><p role="status">{message || 'Reading the bundled baseline, full Kaggle report, and preprocessing benchmark JSON.'}</p></main>;

  async function loadReport(file) {
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.items)) throw new Error('Expected a report object with an items array.');
      if (parsed.summary_only && parsed.items.length) throw new Error('A summary-only report cannot contain detection rows.');
      setReport(parsed); setRecordPage(0); setFileName(file.name); setMessage(`Loaded ${file.name}`);
    } catch (error) { setMessage(`Could not load report: ${error.message}`); }
  }

  function loadExampleImages(files) {
    const selected = [...files];
    if (!selected.length) return;
    const expected = [activeExample?.raw, activeExample?.ground_truth, activeExample?.prediction].filter(Boolean);
    const matching = selected.filter(file => examples.some(example => [example.raw, example.ground_truth, example.prediction].includes(file.name)));
    const next = Object.fromEntries([...files].map(file => [file.name, URL.createObjectURL(file)]));
    setExampleImages(next);
    setExampleUploadStatus(matching.length
      ? `Loaded ${matching.length} matching local JPG${matching.length === 1 ? '' : 's'}; local files override hosted previews.`
      : `No selected filename matches this example. Expected: ${expected.join(', ')}. The hosted preview remains visible.`);
  }

  function exportReport() {
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob); const link = document.createElement('a');
    link.href = url; link.download = 'roadwatch-report.json'; link.click(); URL.revokeObjectURL(url);
  }

  return <main>
    <header className="masthead"><a className="wordmark" href="#top">ROADWATCH<span> / CUDA INSPECTION</span></a><nav aria-label="Page sections"><a href="#benchmark">Benchmark</a><a href="#iteration">Model notes</a><a href="#report">Report viewer</a></nav><span className="masthead-note"><i/> Kaggle · Tesla T4</span></header>
    <section className="hero" id="top">
      <div className="hero-copy"><p className="kicker">FIELD NOTES 01 <span>·</span> ROAD DAMAGE DETECTION</p><h1>Reading the road,<br/><em>one frame at a time.</em></h1><p className="dek">A reproducible RDD2022 inspection prototype, with its baseline, CUDA preprocessing measurements, and limits in plain view.</p><div className="hero-actions"><a className="text-link" href="#benchmark">Explore the benchmark <ArrowDown size={15}/></a><a className="text-link secondary" href="https://github.com/Vinayk393/roadwatch-cuda" target="_blank" rel="noreferrer">Source on GitHub <ArrowUpRight size={15}/></a></div></div>
      <div className="frame-stage" aria-label="Kaggle held-out example viewer">
        <div className="frame-topline"><span>HELD-OUT TEST / RUN 02 EXAMPLES</span><span>{examples.length} EXAMPLE TRIPLETS · IoU 0.50</span></div>
        {activeImageUrl ? <img className="example-frame" src={activeImageUrl} alt={`${activeExample.kind.replaceAll('_', ' ')} example · ${viewerLayer.replace('_', ' ')}`} /> : <div className="missing-frame"><ImageOff size={18}/><p>This triplet is available in the downloadable report bundle. Select its JPGs below to preview it.</p></div>}
        <div className="frame-controls"><select aria-label="Choose held-out example" value={activeExample.id} onChange={event=>setActiveExampleId(event.target.value)}>{examples.map(example=><option key={example.id} value={example.id}>{example.kind.replaceAll('_',' ')} · {example.image}</option>)}</select><div className="view-switch" role="group" aria-label="Image layer">{[['raw','Raw'],['ground_truth','Ground truth'],['prediction','Prediction']].map(([key,label])=><button key={key} className={viewerLayer===key?'selected':''} onClick={()=>setViewerLayer(key)}>{label}</button>)}</div><label className="frame-upload"><FileUp size={13}/> Add local JPGs<input type="file" accept="image/jpeg,image/png" multiple onChange={event=>loadExampleImages(event.target.files || [])}/></label></div>
        {exampleUploadStatus && <p className="example-upload-status" role="status">{exampleUploadStatus}</p>}
        <div className="frame-caption"><span>{activeExample ? `${activeExample.kind.replaceAll('_',' ').toUpperCase()} · ${activeExample.image}` : 'EXAMPLE FILES NOT LOADED'}</span><span>CHECKPOINT EPOCH {improvedReport.summary?.selected_checkpoint_epoch ?? '—'}</span></div>
      </div>
      <div className="hero-metrics"><div><span>TEST mAP@0.5 · RUN 02</span><b>{improvedMetrics?.map50 != null ? `${(improvedMetrics.map50*100).toFixed(1)}%` : '—'}</b><small>Selected checkpoint · epoch {improvedReport.summary?.selected_checkpoint_epoch ?? '—'}</small></div><div><span>TEST F1 · RUN 02</span><b>{improvedF1 ? `${(improvedF1*100).toFixed(1)}%` : '—'}</b><small>At confidence {improvedMetrics?.confidence_threshold?.toFixed(2) ?? '—'}</small></div><div><span>CUDA PREPROCESS</span><b>{benchmarkRows.find(row=>row.id==='custom_cuda_including_h2d')?.median_ms.toFixed(2) ?? '—'}<small> ms</small></b><small>Median · batch of {benchmark.batch_size}</small></div></div>
    </section>

    <section className="section benchmark" id="benchmark"><div className="section-heading"><div><p className="kicker">01 / SYSTEMS MEASUREMENT</p><h2>Preprocessing, measured.</h2></div><p>Same uint8 NHWC input, float32 normalized NCHW output. {benchmark.warmup_runs} warmups · {benchmark.repeats} repeats · batch {benchmark.batch_size}.</p></div>
      <div className="benchmark-layout"><div className="chart"><div className="chart-head"><span>{chartLabel}</span><div className="segmented" role="group" aria-label="Benchmark measure"><button className={benchmarkMetric==='median_ms'?'selected':''} onClick={()=>setBenchmarkMetric('median_ms')}>Median</button><button className={benchmarkMetric==='p90_ms'?'selected':''} onClick={()=>setBenchmarkMetric('p90_ms')}>p90</button><button className={benchmarkMetric==='images_per_second'?'selected':''} onClick={()=>setBenchmarkMetric('images_per_second')}>img/s</button></div></div>{benchmarkRows.map((row,index)=><div className={`bar-row ${index===2?'accent':''}`} key={row.id}><span className="bar-name">{row.name}</span><div className="bar-track"><i style={{width:`${Math.max(3,row[benchmarkMetric]/maxValue*100)}%`}}/></div><b>{chartValue(row)}</b></div>)}<div className="axis"><span>0</span><span>{benchmarkMetric==='images_per_second'?'Higher is faster':'Lower is faster'}</span></div></div>
      <aside className="measurement"><p className="kicker">RUN CONFIGURATION</p><dl><div><dt>Device</dt><dd>{benchmark.gpu}</dd></div><div><dt>Input</dt><dd>{benchmark.image_shape_hwc[0]} × {benchmark.image_shape_hwc[1]} RGB</dd></div><div><dt>Precision</dt><dd>{benchmark.precision}</dd></div><div><dt>Warmup / repeats</dt><dd>{benchmark.warmup_runs} / {benchmark.repeats}</dd></div><div><dt>Kernel check</dt><dd><Check size={13}/> max error {benchmark.custom_cuda_max_abs_error.toExponential(2)}</dd></div></dl><p className="method">GPU timings include host-to-device transfer and synchronization; device-to-host transfer is excluded. These are preprocessing-only timings, not detector latency.</p></aside></div>
      <div className="scope-strip"><Gauge size={16}/><p><b>Scope:</b> {benchmarkRows.map(row=>`${row.name}: ${row.median_ms.toFixed(3)} ms`).join(' · ')} median. Inputs are batched identically; output remains on the GPU for both GPU paths.</p><span>NO END-TO-END CLAIM</span></div>
    </section>

    <section className="section model-section" id="iteration"><div className="section-heading"><div><p className="kicker">02 / MODEL ITERATION</p><h2>A stronger run, still a prototype.</h2></div><p>The same seeded 70 / 15 / 15 image split. The improved checkpoint and confidence threshold were selected with validation data; the held-out test set was evaluated once.</p></div><div className="run-compare"><article className="run-card baseline-card"><div className="run-label"><span>RUN 01 · BASELINE</span><span>HELD-OUT TEST</span></div><h3>{baselineReport.summary?.model?.split(' · ')[0] || 'Baseline model'}</h3><p>{baselineReport.summary?.train_images ?? '—'} train · {baselineReport.summary?.validation_images ?? '—'} validation · {baselineMetrics?.images ?? '—'} test images<br/>{baselineReport.summary?.epochs ?? '—'} epoch · {baselineReport.summary?.training_steps ?? '—'} steps · {baselineReport.summary?.gpu || 'GPU not reported'}</p><div className="metric-pair"><div><span>PRECISION</span><b>{baselineMetrics?.precision != null ? `${(baselineMetrics.precision*100).toFixed(2)}%` : '—'}</b></div><div><span>RECALL</span><b>{baselineMetrics?.recall != null ? `${(baselineMetrics.recall*100).toFixed(2)}%` : '—'}</b></div><div><span>F1</span><b>{f1 ? `${(f1*100).toFixed(1)}%` : '—'}</b></div></div><div className="run-foot">CONFIDENCE {baselineMetrics?.confidence_threshold ?? '—'} <span>IoU {baselineMetrics?.iou_threshold?.toFixed(2) ?? '—'}</span></div></article><article className="run-card improved-card"><div className="run-label"><span>RUN 02 · VALIDATION-SELECTED</span><span>HELD-OUT TEST</span></div><h3>{improvedReport.summary?.model || 'Improved run'}</h3><p>{improvedReport.summary?.train_images ?? '—'} train · {improvedReport.summary?.validation_images ?? '—'} validation · {improvedMetrics?.images ?? '—'} test images<br/>{improvedReport.summary?.epochs ?? '—'} epochs completed · best checkpoint epoch {improvedReport.summary?.selected_checkpoint_epoch ?? '—'} · {improvedReport.summary?.gpu || 'GPU not reported'}</p><div className="metric-pair"><div><span>PRECISION</span><b>{improvedMetrics?.precision != null ? `${(improvedMetrics.precision*100).toFixed(2)}%` : '—'}</b></div><div><span>RECALL</span><b>{improvedMetrics?.recall != null ? `${(improvedMetrics.recall*100).toFixed(2)}%` : '—'}</b></div><div><span>mAP@0.5</span><b>{improvedMetrics?.map50 != null ? `${(improvedMetrics.map50*100).toFixed(1)}%` : '—'}</b></div></div><div className="class-ap-list">{Object.entries(improvedMetrics?.per_class || {}).map(([code, metric])=><span key={code}><b>{code}</b> {(metric.ap50*100).toFixed(1)}% AP</span>)}</div><div className="run-foot">CONFIDENCE {improvedMetrics?.confidence_threshold?.toFixed(2) ?? '—'} <span>IoU {improvedMetrics?.iou_threshold?.toFixed(2) ?? '—'} · F1 {improvedF1 ? `${(improvedF1*100).toFixed(1)}%` : '—'}</span></div></article></div>
      <div className="training-history"><div className="history-heading"><p className="kicker">TRAINING HISTORY · RUN 02</p><h3>Validation guided the checkpoint.</h3><p>{trainingHistory.length} recorded epochs; best validation mAP@0.50 at epoch {improvedReport.summary?.selected_checkpoint_epoch ?? '—'}. The test split was not used for selection. Per-threshold precision-recall coordinates are absent from this report, so no PR curve is drawn.</p></div><div className="history-charts"><HistoryChart entries={trainingHistory} field="mean_training_loss" label="Training loss"/><HistoryChart entries={trainingHistory} field="validation_map50" label="Validation mAP@0.50"/></div></div>
      <div className="failures"><div className="failure-heading"><p className="kicker">ERROR ANALYSIS</p><h3>Review the exported frame triplets.</h3></div><p>Four resized held-out examples are hosted above with raw, ground-truth, and prediction views. Two more are included in the downloadable report bundle.</p><a href="#top" className="text-link">Open example viewer <ArrowDown size={14}/></a></div>
    </section>

    <section className="section report-section" id="report"><div className="section-heading"><div><p className="kicker">03 / PORTFOLIO REPORT VIEWER</p><h2>Bring an inspection report.</h2></div><p>Summary-only files display the metrics they contain. Detailed Kaggle exports can populate image-level records below.</p></div><div className="report-toolbar"><div><b>{fileName}</b><span>{report.summary_only ? 'SUMMARY ONLY · NO INDIVIDUAL DETECTIONS' : `${rows.length} REPORT RECORDS`}</span></div><div className="report-actions"><label className="load-button"><FileUp size={16}/> Load report JSON<input type="file" accept="application/json,.json" onChange={event=>loadReport(event.target.files?.[0])}/></label><button className="quiet-button" onClick={exportReport}><Download size={15}/> Export current JSON</button><button className="reset-button" aria-label="Restore bundled Kaggle report" onClick={()=>{setReport(improvedReport);setRecordPage(0);setFileName('Bundled Kaggle report');setMessage('Bundled Kaggle report restored')}}><RotateCcw size={15}/></button></div></div>{message&&<p className="feedback" role="status">{message}</p>}
      <div className="result-strip"><div><span>DATASET</span><b>{report.dataset || 'Not specified'}</b></div><div><span>MODEL / EPOCHS</span><b>{report.summary?.model || 'Not reported'}</b></div><div><span>TEST IMAGES</span><b>{report.metrics?.images ?? report.summary?.test_images ?? '—'}</b></div><div><span>PRECISION / RECALL</span><b>{report.metrics?.precision != null ? `${(report.metrics.precision*100).toFixed(1)}% / ${(report.metrics.recall*100).toFixed(1)}%` : 'Not measured'}</b></div><div><span>mAP@0.5</span><b>{report.metrics?.map50 != null ? `${(report.metrics.map50*100).toFixed(1)}%` : 'Not measured'}</b></div><div><span>GPU</span><b>{report.summary?.gpu || report.summary?.device || 'Not reported'}</b></div><div><span>GENERATED</span><b>{dateLabel(report.generated_at)}</b></div></div>
      <div className="queue-head"><div><h3>Image-level inspection records <span>{visibleRows.length} / {rows.length}</span></h3><p>Severity is a review-priority heuristic. Location is shown only when present in the report.</p></div><div className="record-filters"><input aria-label="Search records" value={query} onChange={event=>{setQuery(event.target.value);setRecordPage(0)}} placeholder="Search image, class, or ID"/><label>Result<select aria-label="Filter by result" value={matchFilter} onChange={event=>{setMatchFilter(event.target.value);setRecordPage(0)}}><option value="all">All results</option><option value="true_positive">True positive</option><option value="false_positive">False positive</option></select></label><label>Class<select aria-label="Filter by class" value={classFilter} onChange={event=>{setClassFilter(event.target.value);setRecordPage(0)}}><option value="all">All classes</option><option value="D00">D00 · Longitudinal</option><option value="D10">D10 · Transverse</option><option value="D20">D20 · Alligator</option><option value="D40">D40 · Pothole</option></select></label></div></div><div className="records">{visibleRows.length ? pageRows.map((row,index)=><article className="record" key={row.id || index}><span className="record-id">{row.id || `RECORD ${recordPage*pageSize+index+1}`}</span><b>{row.type || row.class || 'Defect'}</b><span>{row.image || row.frame || 'Image not identified'}</span><span>{row.confidence != null ? `${Math.round(row.confidence*100)}% confidence` : 'Confidence not reported'}</span><span className={`match-status ${row.match_status || ''}`}>{row.match_status?.replaceAll('_',' ') || 'Not scored'}</span><span>{row.severity || 'Priority not reported'}</span><span>{row.location || 'Location unavailable'}</span></article>) : <div className="no-records"><ImageOff size={18}/><span>{report.summary_only ? 'This verified baseline has no individual detections. No sample rows are invented.' : 'No records match this filter.'}</span></div>}</div><div className="record-pagination"><span>Showing {visibleRows.length ? recordPage*pageSize+1 : 0}–{Math.min((recordPage+1)*pageSize,visibleRows.length)} of {visibleRows.length}</span><div><button disabled={recordPage===0} onClick={()=>setRecordPage(page=>Math.max(0,page-1))}>Previous</button><span>Page {Math.min(recordPage+1,pageCount)} of {pageCount}</span><button disabled={recordPage>=pageCount-1} onClick={()=>setRecordPage(page=>Math.min(pageCount-1,page+1))}>Next</button></div></div>
    </section>
    <footer className="page-footer"><span>ROADWATCH CUDA · ENGINEERING CASE STUDY</span><span>Decision support only · verify defects in the field</span><a href="#top">Back to top <ChevronDown size={14}/></a></footer>
  </main>;
}

createRoot(document.getElementById('root')).render(<App/>);
