/**
 * DEMO MODE ENGINE — NOT A BACKEND.
 * ------------------------------------------------------------------
 * Used only when no FastAPI URL is configured. It performs NO document
 * retrieval, embedding or LLM call. It matches a few keywords and returns
 * pre-written sample answers so the interface (markdown, tables, code,
 * source cards, grounded / not-grounded states) can be explored.
 * Every message produced here is flagged `demo: true` and labelled in the UI.
 */
import type { AskOptions, AskResult, UploadResult } from "./api";
import type { Source } from "./types";

export const DEMO_DOC_ID = "demo-deep-learning";
export const DEMO_DOC_NAME = "Fundamentals of Deep Learning.pdf";

function wait(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) return reject(new DOMException("Aborted", "AbortError"));
    const t = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(t);
        reject(new DOMException("Aborted", "AbortError"));
      },
      { once: true },
    );
  });
}

interface Rule {
  test: RegExp;
  answer: string;
  sources: { page: number; snippet: string }[];
}

const RULES: Rule[] = [
  {
    test: /summar|overview|key ideas|main ideas/i,
    answer: `Here is a **sample summary** of the demo document, *Fundamentals of Deep Learning*:

1. **Neural networks learn representations.** Layers of simple units transform raw input into progressively more abstract features.
2. **Training is optimisation.** A loss function measures error and *gradient descent* adjusts the weights to reduce it.
3. **Backpropagation** efficiently computes the gradients through every layer.
4. **Generalisation matters.** Regularisation, dropout and more data help prevent overfitting.
5. **Architectures specialise.** Convolutional networks suit images, recurrent and attention models suit sequences.

> This is placeholder demo text. Connect the FastAPI backend to get real summaries of your uploaded PDFs.`,
    sources: [
      { page: 1, snippet: "Deep learning is a family of methods that learn hierarchical representations directly from data, replacing hand-crafted features." },
      { page: 12, snippet: "Training a network means minimising a loss function by iteratively updating its parameters." },
    ],
  },
  {
    test: /backprop|back-prop|chain rule/i,
    answer: `**Backpropagation** is the algorithm that tells a neural network *how much each weight contributed to the error*.

### How it works
1. **Forward pass** — inputs flow through the layers to produce a prediction.
2. **Loss** — the prediction is compared with the target.
3. **Backward pass** — the *chain rule* propagates the error gradient from the output layer back to the first layer.
4. **Update** — each weight moves a small step against its gradient.

\`\`\`python
loss = criterion(model(x), y)
loss.backward()      # backpropagation
optimizer.step()     # update weights
optimizer.zero_grad()
\`\`\`

In short: forward to predict, backward to learn.`,
    sources: [
      { page: 47, snippet: "Backpropagation applies the chain rule layer by layer, reusing intermediate results to compute all gradients in a single backward sweep." },
      { page: 49, snippet: "Each parameter is updated in the direction that most reduces the loss, scaled by the learning rate." },
    ],
  },
  {
    test: /gradient descent|learning rate|optimi[sz]er|\bsgd\b|\badam\b/i,
    answer: `**Gradient descent** minimises the loss by repeatedly stepping the parameters in the direction of steepest decrease.

- **Learning rate** — step size; too large diverges, too small crawls.
- **Batch / mini-batch / stochastic** — how many samples are used per update.
- **Momentum & Adam** — smooth updates using running averages of past gradients.

| Variant | Data per step | Trade-off |
| --- | --- | --- |
| Batch | Entire dataset | Stable, but slow |
| Mini-batch | 16–512 samples | Best balance in practice |
| Stochastic | 1 sample | Noisy, fast updates |`,
    sources: [
      { page: 31, snippet: "The learning rate controls the magnitude of each update; adaptive methods such as Adam tune it per parameter." },
    ],
  },
  {
    test: /overfit|regulari[sz]|dropout|generali[sz]/i,
    answer: `The most important techniques to prevent **overfitting** are:

1. **More (or augmented) data** — the best remedy there is.
2. **Regularisation** — L1/L2 weight penalties keep weights small.
3. **Dropout** — randomly disable units during training so the network cannot rely on any single path.
4. **Early stopping** — stop when validation loss starts rising.
5. **Simpler models** — fewer layers or units when data is scarce.

Always monitor *training vs. validation* loss: a widening gap is the signature of overfitting.`,
    sources: [
      { page: 78, snippet: "Overfitting occurs when a model memorises training examples instead of learning patterns that transfer to unseen data." },
      { page: 81, snippet: "Dropout randomly sets a fraction of activations to zero during training, acting as an inexpensive ensemble." },
    ],
  },
  {
    test: /cnn|convolution|image/i,
    answer: `**Convolutional neural networks (CNNs)** are designed for grid-like data such as images.

- **Convolution layers** slide small filters over the input to detect local patterns (edges → textures → objects).
- **Pooling layers** downsample, adding translation tolerance.
- **Weight sharing** means far fewer parameters than a fully connected layer.`,
    sources: [{ page: 104, snippet: "Convolutional layers apply the same small filter at every spatial position, drastically reducing the number of parameters." }],
  },
  {
    test: /compare|difference|activation|relu|sigmoid|tanh/i,
    answer: `A quick comparison of common **activation functions**:

| Function | Range | Strength | Weakness |
| --- | --- | --- | --- |
| Sigmoid | (0, 1) | Probabilistic output | Vanishing gradients |
| Tanh | (−1, 1) | Zero-centred | Still saturates |
| ReLU | [0, ∞) | Fast, sparse, default choice | "Dead" neurons |
| GELU | ≈ (−0.17, ∞) | Smooth, common in transformers | Slightly costlier |`,
    sources: [{ page: 22, snippet: "Non-linear activation functions allow stacked layers to represent functions a single linear layer cannot." }],
  },
  {
    test: /neural network|perceptron|deep learning|neuron|explain|concept|what is/i,
    answer: `A **neural network** is a function built from layers of simple units (neurons).

Each neuron:
- multiplies its inputs by **weights**,
- adds a **bias**,
- applies a non-linear **activation**.

Stacking many such layers lets the network learn increasingly abstract features — which is why it is called *deep* learning. Weights are learned from examples by minimising a loss with gradient descent.`,
    sources: [
      { page: 15, snippet: "A neuron computes a weighted sum of its inputs, adds a bias term and passes the result through an activation function." },
      { page: 18, snippet: "Depth allows a network to compose simple features into complex ones." },
    ],
  },
];

const CODE_RULE = /\b(code|python|pytorch|implement|snippet)\b/i;
const GREETING = /^(hi|hello|hey|good (morning|afternoon|evening)|help|what can you do)\b/i;

export async function demoAsk(opts: AskOptions): Promise<AskResult> {
  await wait(900 + Math.random() * 900, opts.signal);
  const q = opts.question.trim();
  const ready = opts.documents.filter((d) => d.enabled && d.status === "ready");
  const demoDocActive = ready.some((d) => d.id === DEMO_DOC_ID);

  if (GREETING.test(q)) {
    return {
      demo: true,
      sources: [],
      answer: `Hello! I'm **KNOWLY AI** — currently running in **demo mode**.

Once the FastAPI backend is connected I will:
- answer questions grounded in the PDFs of your *Knowledge Library*,
- cite the **filename, page and passage** behind every answer,
- tell you honestly when your documents don't contain the answer.

For now, try asking about *backpropagation*, *overfitting* or *gradient descent* to see the sample answers.`,
    };
  }

  if (!opts.useKnowledge) {
    return {
      demo: true,
      grounded: undefined,
      sources: [],
      answer: `Knowledge library is switched **off**, so I would normally answer from the model's general knowledge only.

The demo engine has no language model attached — connect the FastAPI backend in **Settings → Backend** to get real answers.`,
    };
  }

  const rule = RULES.find((r) => r.test.test(q));
  if (rule && demoDocActive) {
    let answer = rule.answer;
    if (CODE_RULE.test(q) && !answer.includes("```")) {
      answer += `\n\n\`\`\`python\nimport torch.nn as nn\n\nmodel = nn.Sequential(\n    nn.Linear(784, 128),\n    nn.ReLU(),\n    nn.Linear(128, 10),\n)\n\`\`\``;
    }
    const sources: Source[] = rule.sources.map((s) => ({ filename: DEMO_DOC_NAME, ...s }));
    return { demo: true, grounded: true, sources, answer };
  }

  const userDocs = ready.filter((d) => d.id !== DEMO_DOC_ID);
  return {
    demo: true,
    grounded: false,
    sources: [],
    answer: ready.length
      ? `I couldn't find sufficient information about this in the knowledge base.

${
  userDocs.length
    ? `**Demo mode can't search your uploaded documents** (${userDocs.map((d) => `*${d.name}*`).join(", ")}) — no indexing or retrieval is happening yet. Connect the FastAPI backend in **Settings → Backend** to ask questions about them.`
    : "Try rephrasing, or add more documents to the Knowledge Library."
}`
      : `There are **no enabled documents** in your Knowledge Library, so there is nothing to ground an answer in.

Open the **Knowledge Library** to upload a PDF or enable an existing one.`,
  };
}

export async function demoUpload(
  file: File,
  onStage?: (stage: "uploading" | "processing") => void,
): Promise<UploadResult> {
  onStage?.("uploading");
  await wait(700);
  onStage?.("processing");
  await wait(1400);
  return { id: undefined, filename: file.name, pages: null, demo: true };
}
