"""
Elasticsearch client for resume-job matching system.
Handles connection to Elastic Serverless instance and provides basic operations.
"""

import os
import json
import logging
from typing import Dict, List, Any, Optional
from elasticsearch import Elasticsearch
from dotenv import load_dotenv

load_dotenv()

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class ElasticsearchClient:
    """Client for interacting with Elasticsearch Serverless instance."""

    def __init__(self):
        """Initialize Elasticsearch client with serverless configuration."""
        self.client = Elasticsearch(
            cloud_id=os.getenv("ELASTIC_CLOUD_ID"),
            api_key=os.getenv("ELASTIC_API_KEY"),
            # For serverless, we use API key authentication
        )

        # Test connection
        try:
            info = self.client.info()
            logger.info(f"Connected to Elasticsearch: {info['version']['number']}")
        except Exception as e:
            logger.error(f"Failed to connect to Elasticsearch: {e}")
            raise

    def create_resume_index(self, index_name: str = "resumes") -> bool:
        """
        Create index for storing resumes with semantic search capabilities.

        Args:
            index_name: Name of the index to create

        Returns:
            True if successful, False otherwise
        """
        try:
            # Define mapping with semantic_text fields for key resume sections
            mapping = {
                "mappings": {
                    "properties": {
                        "fullName": {"type": "keyword"},
                        "location": {"type": "keyword"},
                        "email": {"type": "keyword"},
                        "phone": {"type": "keyword"},
                        "linkedin": {"type": "keyword"},
                        "headline": {
                            "type": "semantic_text"
                        },
                        "aboutMe": {
                            "type": "semantic_text"
                        },
                        "education": {
                            "type": "semantic_text"
                        },
                        "experience": {
                            "type": "semantic_text"
                        },
                        "preferredJobRole": {
                            "type": "semantic_text"
                        },
                        "skills": {
                            "type": "semantic_text"
                        },
                        "full_text": {
                            "type": "semantic_text"
                        },
                        "created_at": {"type": "date"}
                    }
                }
            }

            # Create index if it doesn't exist
            if not self.client.indices.exists(index=index_name):
                self.client.indices.create(index=index_name, body=mapping)
                logger.info(f"Created index: {index_name}")
            else:
                logger.info(f"Index {index_name} already exists")

            return True

        except Exception as e:
            logger.error(f"Error creating resume index: {e}")
            return False

    def create_job_index(self, index_name: str = "job_descriptions") -> bool:
        """
        Create index for storing job descriptions with semantic search capabilities.

        Args:
            index_name: Name of the index to create

        Returns:
            True if successful, False otherwise
        """
        try:
            # Define mapping with semantic_text fields for job description sections
            mapping = {
                "mappings": {
                    "properties": {
                        "job_id": {"type": "keyword"},
                        "title": {
                            "type": "semantic_text"
                        },
                        "company": {"type": "keyword"},
                        "location": {"type": "keyword"},
                        "description": {
                            "type": "semantic_text"
                        },
                        "requirements": {
                            "type": "semantic_text"
                        },
                        "skills_required": {
                            "type": "semantic_text"
                        },
                        "experience_level": {"type": "keyword"},
                        "salary_range": {"type": "keyword"},
                        "full_text": {
                            "type": "semantic_text"
                        },
                        "created_at": {"type": "date"}
                    }
                }
            }

            # Create index if it doesn't exist
            if not self.client.indices.exists(index=index_name):
                self.client.indices.create(index=index_name, body=mapping)
                logger.info(f"Created index: {index_name}")
            else:
                logger.info(f"Index {index_name} already exists")

            return True

        except Exception as e:
            logger.error(f"Error creating job index: {e}")
            return False

    def ingest_resume(self, resume_data: Dict[str, Any], index_name: str = "resumes") -> bool:
        """
        Ingest a resume document into Elasticsearch.

        Args:
            resume_data: Resume data following the specified schema
            index_name: Target index name

        Returns:
            True if successful, False otherwise
        """
        try:
            # Add timestamp
            resume_data["created_at"] = "now"

            # Create full_text field by combining all text fields
            text_fields = [
                resume_data.get("headline", ""),
                resume_data.get("aboutMe", ""),
                resume_data.get("education", ""),
                resume_data.get("experience", ""),
                resume_data.get("preferredJobRole", "")
            ]
            resume_data["full_text"] = " ".join(filter(None, text_fields))

            # Index the document
            response = self.client.index(
                index=index_name,
                body=resume_data
            )

            logger.info(f"Ingested resume for {resume_data.get('fullName', 'Unknown')}: {response['_id']}")
            return True

        except Exception as e:
            logger.error(f"Error ingesting resume: {e}")
            return False

    def ingest_job(self, job_data: Dict[str, Any], index_name: str = "job_descriptions") -> bool:
        """
        Ingest a job description into Elasticsearch.

        Args:
            job_data: Job description data
            index_name: Target index name

        Returns:
            True if successful, False otherwise
        """
        try:
            # Add timestamp
            job_data["created_at"] = "now"

            # Create full_text field by combining all text fields
            text_fields = [
                job_data.get("title", ""),
                job_data.get("description", ""),
                job_data.get("requirements", ""),
                job_data.get("skills_required", "")
            ]
            job_data["full_text"] = " ".join(filter(None, text_fields))

            # Index the document
            response = self.client.index(
                index=index_name,
                body=job_data
            )

            logger.info(f"Ingested job: {job_data.get('title', 'Unknown')} at {job_data.get('company', 'Unknown')}: {response['_id']}")
            return True

        except Exception as e:
            logger.error(f"Error ingesting job: {e}")
            return False

    def semantic_search_resumes(self, query: str, index_name: str = "resumes", size: int = 10) -> List[Dict]:
        """
        Perform semantic search on resumes.

        Args:
            query: Search query
            index_name: Index to search
            size: Number of results to return

        Returns:
            List of matching resume documents
        """
        try:
            search_body = {
                "query": {
                    "semantic": {
                        "field": "full_text",
                        "query": query
                    }
                },
                "size": size,
                "sort": {"_score": "desc"}
            }

            response = self.client.search(index=index_name, body=search_body)
            return response["hits"]["hits"]

        except Exception as e:
            logger.error(f"Error in semantic search: {e}")
            return []

    def semantic_search_jobs(self, query: str, index_name: str = "job_descriptions", size: int = 10) -> List[Dict]:
        """
        Perform semantic search on job descriptions.

        Args:
            query: Search query
            index_name: Index to search
            size: Number of results to return

        Returns:
            List of matching job documents
        """
        try:
            search_body = {
                "query": {
                    "semantic": {
                        "field": "full_text",
                        "query": query
                    }
                },
                "size": size,
                "sort": {"_score": "desc"}
            }

            response = self.client.search(index=index_name, body=search_body)
            return response["hits"]["hits"]

        except Exception as e:
            logger.error(f"Error in semantic search: {e}")
            return []

    def find_resume_by_name(self, candidate_name: str, index_name: str = "resumes") -> Optional[Dict]:
        """
        Find a resume by candidate name.

        Args:
            candidate_name: Name of the candidate
            index_name: Index to search

        Returns:
            Resume document if found, None otherwise
        """
        try:
            search_body = {
                "query": {
                    "match": {
                        "fullName": candidate_name
                    }
                },
                "size": 1
            }

            response = self.client.search(index=index_name, body=search_body)
            hits = response["hits"]["hits"]

            if hits:
                return hits[0]
            return None

        except Exception as e:
            logger.error(f"Error finding resume: {e}")
            return None

    def find_job_by_id(self, job_id: str, index_name: str = "job_descriptions") -> Optional[Dict]:
        """
        Find a job description by job ID.

        Args:
            job_id: ID of the job
            index_name: Index to search

        Returns:
            Job document if found, None otherwise
        """
        try:
            search_body = {
                "query": {
                    "match": {
                        "job_id": job_id
                    }
                },
                "size": 1
            }

            response = self.client.search(index=index_name, body=search_body)
            hits = response["hits"]["hits"]

            if hits:
                return hits[0]
            return None

        except Exception as e:
            logger.error(f"Error finding job: {e}")
            return None