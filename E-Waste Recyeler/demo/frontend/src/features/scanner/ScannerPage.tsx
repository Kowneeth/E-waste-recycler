import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { classify } from '../../services/api'
import type { WasteItem } from '../../types/api'
import type { ImageModel, Webcam } from '../../types/teachablemachine-image'

interface ModelConfig {
  modelVersion: string;
  labels: string[];
  confidenceThreshold: number;
  unknownState: string;
}

export function ScannerPage() {
  const [model, setModel] = useState<ImageModel | null>(null)
  const [config, setConfig] = useState<ModelConfig | null>(null)
  const [prediction, setPrediction] = useState('')
  const [confidence, setConfidence] = useState<number | null>(null)
  const [result, setResult] = useState<WasteItem | null>(null)
  const [error, setError] = useState('')
  const webcamRef = useRef<Webcam | null>(null)
  const cameraContainerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    async function load() {
      try {
        const [versionResponse, metadataResponse] = await Promise.all([
          fetch('/model/model_version.json'),
          fetch('/model/metadata.json'),
        ])
        const version = await versionResponse.json() as ModelConfig
        const metadata = await metadataResponse.json() as { labels: string[] }
        if (JSON.stringify(version.labels) !== JSON.stringify(metadata.labels)) {
          throw new Error('Model labels do not match the version manifest.')
        }
        const loaded = await window.tmImage.load(
          '/model/model.json',
          '/model/metadata.json',
        )
        setConfig(version)
        setModel(loaded)
      } catch (exception) {
        setError(exception instanceof Error ? exception.message : 'Model unavailable.')
      }
    }
    void load()
  }, [])

  async function predict(source: HTMLCanvasElement | HTMLImageElement) {
    if (!model || !config) return
    const predictions = await model.predict(source)
    const best = predictions.reduce((previous, current) =>
      previous.probability > current.probability ? previous : current)
    setConfidence(best.probability)
    if (best.probability >= config.confidenceThreshold
        && config.labels.includes(best.className)) {
      setPrediction(best.className)
    } else {
      setPrediction(config.unknownState)
    }
  }

  async function startCamera() {
    setError('')
    const webcam = new window.tmImage.Webcam(300, 300, true)
    await webcam.setup()
    await webcam.play()
    webcamRef.current = webcam
    const container = cameraContainerRef.current
    if (container) {
      container.replaceChildren(webcam.canvas)
    }
    const loop = async () => {
      if (webcamRef.current !== webcam) return
      webcam.update()
      await predict(webcam.canvas)
      window.requestAnimationFrame(loop)
    }
    window.requestAnimationFrame(loop)
  }

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    if (webcamRef.current) {
      await webcamRef.current.stop()
      webcamRef.current = null
    }
    const image = new Image()
    image.src = URL.createObjectURL(file)
    image.onload = () => void predict(image)
  }

  async function save() {
    if (!prediction || prediction === config?.unknownState) return
    try {
      setResult(await classify(prediction))
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Unable to save scan.')
    }
  }

  return (
    <section>
      <h1 className="text-3xl font-bold text-emerald-800">Scanner</h1>
      <p className="mt-2 text-slate-600">Use a clear image of one e-waste item.</p>
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div className="rounded-xl bg-white p-6 shadow">
          <div ref={cameraContainerRef} className="min-h-72 rounded border bg-slate-100" />
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" onClick={() => void startCamera()} className="rounded bg-emerald-700 px-4 py-2 text-white">
              Start camera
            </button>
            <label className="cursor-pointer rounded bg-amber-500 px-4 py-2 text-slate-950">
              Upload photo
              <input type="file" accept="image/*" className="sr-only" onChange={(event) => void upload(event)} />
            </label>
          </div>
          <p className="mt-4" role="status">
            {prediction || 'Waiting...'}
            {confidence !== null && ` · ${(confidence * 100).toFixed(1)}%`}
          </p>
          <p className="mt-2 text-sm text-slate-600" role="status">
            {config
              ? `${config.modelVersion} · threshold ${config.confidenceThreshold}`
              : 'Loading model metadata...'}
          </p>
          {error && <p role="alert" className="mt-3 text-red-700">{error}</p>}
          <button type="button" disabled={!prediction || prediction === config?.unknownState} onClick={() => void save()} className="mt-4 rounded bg-blue-700 px-4 py-2 text-white disabled:opacity-50">
            Identify and save
          </button>
        </div>
        {result && (
          <article className="rounded-xl bg-white p-6 shadow">
            <h2 className="text-2xl font-bold">{result.name}</h2>
            <p className={result.isHazardous ? 'mt-3 text-red-700' : 'mt-3 text-emerald-700'}>
              {result.isHazardous ? 'Hazardous' : 'Safe'}: {result.dangerDetails}
            </p>
            <h3 className="mt-5 font-bold">Safe handling</h3>
            <p>{result.safeHandling}</p>
            <h3 className="mt-5 font-bold">Recycling instructions</h3>
            <p className="whitespace-pre-line">{result.recyclingSteps}</p>
            <h3 className="mt-5 font-bold">Components</h3>
            <ul className="list-disc pl-5">{result.components.map(component => <li key={component}>{component}</li>)}</ul>
            {result.reviewRequired && (
              <p className="mt-5 rounded bg-amber-100 p-3 text-sm">
                Safety information is legacy-unreviewed and requires authorized review.
              </p>
            )}
          </article>
        )}
      </div>
    </section>
  )
}
