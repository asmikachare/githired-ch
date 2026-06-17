"""
Simple test script to verify Elasticsearch connection.
"""

import os
from elasticsearch import Elasticsearch
from dotenv import load_dotenv

load_dotenv()

def test_elasticsearch_connection():
    """Test different connection methods to Elasticsearch."""

    cloud_id = os.getenv("ELASTIC_CLOUD_ID")
    api_key = os.getenv("ELASTIC_API_KEY")

    print(f"Testing connection...")
    print(f"Cloud ID: {cloud_id}")
    print(f"API Key: {api_key[:10]}...{api_key[-5:] if api_key else 'None'}")

    # Method 1: Direct URL connection
    if cloud_id and cloud_id.startswith("https://"):
        print("\n=== Testing direct URL connection ===")
        try:
            client = Elasticsearch(
                hosts=[cloud_id],
                api_key=api_key,
                verify_certs=True,
                request_timeout=10
            )

            info = client.info()
            print("✅ Connection successful!")
            print(f"Cluster: {info.get('cluster_name', 'Unknown')}")
            print(f"Version: {info.get('version', {}).get('number', 'Unknown')}")
            return client

        except Exception as e:
            print(f"❌ Direct URL connection failed: {e}")

    # Method 2: Cloud ID format (if user has proper format)
    print("\n=== Testing Cloud ID connection ===")
    try:
        # Try to extract proper cloud ID from URL
        if cloud_id and cloud_id.startswith("https://"):
            # Extract deployment name from URL
            deployment_name = cloud_id.split("//")[1].split(".")[0]
            # Create a mock cloud ID - this might not work without proper base64
            test_cloud_id = f"{deployment_name}:dXMtY2VudHJhbDEuZ2NwLmVsYXN0aWMtY2xvdWQuY29tOjQ0MyQ="
            print(f"Trying cloud ID: {test_cloud_id}")
        else:
            test_cloud_id = cloud_id

        client = Elasticsearch(
            cloud_id=test_cloud_id,
            api_key=api_key,
            request_timeout=10
        )

        info = client.info()
        print("✅ Cloud ID connection successful!")
        print(f"Cluster: {info.get('cluster_name', 'Unknown')}")
        print(f"Version: {info.get('version', {}).get('number', 'Unknown')}")
        return client

    except Exception as e:
        print(f"❌ Cloud ID connection failed: {e}")

    print("\n❌ All connection methods failed.")
    print("\nTroubleshooting tips:")
    print("1. Verify your Elasticsearch deployment is running")
    print("2. Check if your API key is correct and has proper permissions")
    print("3. Try getting the proper Cloud ID from Elastic Cloud console")
    print("4. Ensure your deployment allows API key authentication")

    return None

if __name__ == "__main__":
    client = test_elasticsearch_connection()

    if client:
        print("\n=== Testing basic operations ===")
        try:
            # Test if we can list indices
            indices = client.cat.indices(format="json")
            print(f"✅ Can list indices: {len(indices)} found")

            # Test if we can create a simple index
            test_index = "test_connection_index"
            if client.indices.exists(index=test_index):
                client.indices.delete(index=test_index)

            client.indices.create(index=test_index, body={"mappings": {"properties": {"test": {"type": "text"}}}})
            print(f"✅ Can create indices")

            # Clean up
            client.indices.delete(index=test_index)
            print(f"✅ Can delete indices")

            print("\n🎉 All tests passed! Your Elasticsearch connection is working.")

        except Exception as e:
            print(f"❌ Operation test failed: {e}")
    else:
        print("\n💡 Please check your .env file and Elasticsearch deployment settings.")