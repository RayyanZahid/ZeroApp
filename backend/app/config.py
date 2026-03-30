from functools import lru_cache
from pydantic import Field
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    ghost_database_url: str
    enclivia_api_key: str = Field(..., min_length=1)
    cors_origins: list[str] = ["http://localhost:3000"]

    # AWS Bedrock credentials (for Claude LLM calls)
    aws_access_key_id: str = ""
    aws_secret_access_key: str = ""
    aws_region: str = "us-east-1"

    # OpenAI API key (for OpenViking embeddings)
    openai_api_key: str = ""

    model_config = {"env_file": ".env"}


@lru_cache
def get_settings() -> Settings:
    return Settings()
