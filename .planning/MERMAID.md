# Zero — Architecture Diagrams

## 1. Tool Generation Pipeline (Core Flow)

```mermaid
flowchart TD
    User["👤 User types command"] --> Local["⚡ localClassify()<br/><i>client-side, &lt;50ms</i>"]

    Local -->|keyword match| Skeleton["📦 Skeleton Registry<br/><i>63 pre-built tools</i>"]
    Local -->|no match| Haiku["🧠 Haiku Classifier<br/><i>POST /api/classify</i>"]

    Haiku -->|cache hit| Cache["💾 Tool Cache<br/><i>fuzzy matching</i>"]
    Haiku -->|skeleton match| Skeleton
    Haiku -->|novel request| Sonnet["✨ Sonnet Generator<br/><i>POST /api/generate</i>"]

    Skeleton --> Spawn["🖼️ Sandboxed iframe<br/><i>tool materializes</i>"]
    Cache --> Spawn
    Sonnet -->|"stream HTML"| Spawn

    Spawn --> Canvas["🎨 Zero Canvas<br/><i>drag, resize, compose</i>"]

    style Local fill:#1a1a2e,stroke:#6366f1,color:#fafafa
    style Haiku fill:#1a1a2e,stroke:#6366f1,color:#fafafa
    style Sonnet fill:#1a1a2e,stroke:#6366f1,color:#fafafa
    style Skeleton fill:#0f3460,stroke:#6366f1,color:#fafafa
    style Cache fill:#0f3460,stroke:#6366f1,color:#fafafa
    style Spawn fill:#16213e,stroke:#6366f1,color:#fafafa
    style Canvas fill:#16213e,stroke:#6366f1,color:#fafafa
    style User fill:#6366f1,stroke:#6366f1,color:#fafafa
```

## 2. Full System Architecture

```mermaid
flowchart TB
    subgraph Frontend["Next.js 16 + React 19"]
        CMD["Command Bar"] --> LC["Local Classify"]
        LC --> API["API Routes"]
        API --> ClassifyR["/api/classify"]
        API --> GenerateR["/api/generate"]
        API --> MojoProxy["/api/mojo/*<br/><i>proxy routes</i>"]
        Canvas2["Canvas + ToolWindows"]
        Cockpit["Enclivia Cockpit"]
    end

    subgraph LLM["AWS Bedrock"]
        Claude_H["Claude Haiku<br/><i>classification</i>"]
        Claude_S["Claude Sonnet<br/><i>generation + augment</i>"]
    end

    subgraph Backend["Python FastAPI"]
        Vault_API["Vault API"]
        Mojo_API["Mojo State API"]
        Sessions_API["Sessions API"]
        Recs_API["Recommendations"]
        ContextEng["Context Selection<br/><i>token-budgeted</i>"]
        Decay["Confidence Decay"]
        Seed["Auto-Seed"]
    end

    subgraph Viking["OpenViking — Semantic Retrieval"]
        L0["L0: Vector Search<br/><i>embeddings across abstracts</i>"]
        L1_v["L1: Re-rank<br/><i>Haiku overview scoring</i>"]
        L2_v["L2: Full Read<br/><i>content retrieval</i>"]
    end

    subgraph Storage["Ghost Postgres"]
        DB_Vault[("vault_items")]
        DB_State[("state_entries")]
        DB_Changes[("state_changes")]
        DB_Recs[("recommendations")]
        DB_Sessions[("sessions")]
    end

    ClassifyR --> Claude_H
    GenerateR --> Claude_S
    MojoProxy --> Backend

    Vault_API --> DB_Vault
    Mojo_API --> DB_State
    Sessions_API --> DB_Sessions
    Recs_API --> DB_Recs
    Decay --> DB_State

    DB_Vault -->|"sync"| L0
    DB_State -->|"sync"| L0
    ContextEng --> L0
    L0 --> L1_v
    L1_v --> L2_v
    L2_v -->|"context packet"| Sessions_API

    Sessions_API -->|"memory extraction"| DB_Vault

    Canvas2 -.- CMD
    Cockpit -.- MojoProxy

    style Frontend fill:#1a1a2e,stroke:#6366f1,color:#fafafa
    style LLM fill:#2d1b69,stroke:#6366f1,color:#fafafa
    style Backend fill:#1e3a5f,stroke:#6366f1,color:#fafafa
    style Viking fill:#1b4332,stroke:#2dd4bf,color:#fafafa
    style Storage fill:#0f3460,stroke:#6366f1,color:#fafafa
```

## 3. Enclivia 4-Layer Context Architecture

```mermaid
flowchart BT
    L1["Layer 1: Mocho Kernel<br/><i>structured state, continuity across time</i><br/>priorities · projects · constraints · assumptions"]
    L2["Layer 2: Vault<br/><i>durable context store</i><br/>goals · constraints · decisions · references"]
    OV["OpenViking<br/><i>semantic retrieval engine</i><br/>L0 vector search → L1 re-rank → L2 full read"]
    L3["Layer 3: Session Layer<br/><i>work sessions, decision support</i><br/>tool coordination · context injection"]
    L4["Layer 4: Adjustment Layers<br/><i>'glasses' — overlays</i><br/>tone · formatting · persona"]

    L1 --> OV
    L2 --> OV
    OV -->|"token-budgeted<br/>context packet"| L3
    L3 --> L4

    Review["👤 User Review<br/><i>accept / reject changes</i>"]
    L3 -->|"proposed changes"| Review
    Review -->|"approved"| L1

    Memory["🧠 Memory Extraction<br/><i>Haiku extracts durable learnings</i>"]
    L3 -->|"session messages"| Memory
    Memory -->|"new vault items"| L2

    style L1 fill:#1a1a2e,stroke:#6366f1,color:#fafafa
    style L2 fill:#1e3a5f,stroke:#6366f1,color:#fafafa
    style OV fill:#1b4332,stroke:#2dd4bf,color:#fafafa
    style L3 fill:#2d1b69,stroke:#6366f1,color:#fafafa
    style L4 fill:#3b1d8e,stroke:#6366f1,color:#fafafa
    style Review fill:#6366f1,stroke:#6366f1,color:#fafafa
    style Memory fill:#6366f1,stroke:#6366f1,color:#fafafa
```

## 4. Hackathon Demo Flow (3 minutes)

```mermaid
gantt
    title Demo Timeline (3 min)
    dateFormat ss
    axisFormat %S

    section Hook
    "Tools from language"           :h1, 00, 20s

    section Live Demo
    Instant skeleton spawn          :d1, 20, 15s
    Stream-generate novel tool      :d2, after d1, 15s
    Multi-tool canvas               :d3, after d2, 15s
    Enclivia cockpit + Vault        :d4, after d3, 25s
    Mocho state + recommendations   :d5, after d4, 25s

    section Architecture
    Pipeline + sponsor tools        :a1, after d5, 30s

    section Close
    Vision + one-liner              :c1, after a1, 15s
```

## 5. Sponsor Tool Integration Map

```mermaid
flowchart LR
    subgraph Sponsors["Sponsor Tools (3+)"]
        AWS["☁️ AWS Bedrock<br/><i>Claude Haiku + Sonnet</i>"]
        AER["⚡ Aerospike<br/><i>real-time tool cache</i>"]
        AIR["🔄 Airbyte<br/><i>data pipeline → Vault</i>"]
    end

    subgraph Zero["Zero System"]
        Classify["Classifier"]
        Generate["Generator"]
        CacheSys["Tool Cache"]
        VaultSys["Enclivia Vault"]
    end

    AWS -->|"model inference"| Classify
    AWS -->|"streaming generation"| Generate
    AER -->|"sub-ms lookup"| CacheSys
    AIR -->|"ingest external data"| VaultSys

    style Sponsors fill:#2d1b69,stroke:#6366f1,color:#fafafa
    style Zero fill:#1a1a2e,stroke:#6366f1,color:#fafafa
```
