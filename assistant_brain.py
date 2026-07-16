import boto3
import json
import os


class AssistantBrain:
    def __init__(self):
        # Configure AWS credentials
        self.bedrock_client = boto3.client(
            'bedrock-runtime',
            region_name='us-east-1',
            aws_access_key_id=os.getenv('AWS_ACCESS_KEY_ID'),
            aws_secret_access_key=os.getenv('AWS_SECRET_ACCESS_KEY')
        )
        self.model_id = "meta.llama3-70b-instruct-v1:0"

    def get_response(self, text):
        if not text:
            return "I didn't hear anything."

        try:
            response = self.bedrock_client.converse(
                modelId=self.model_id,
                messages=[{
                    "role": "user",
                    "content": [{"text": text}]
                }],
                inferenceConfig={
                    "maxTokens": 512,
                    "temperature": 0.5,
                    "topP": 0.9
                },
                additionalModelRequestFields={},
                performanceConfig={"latency": "standard"}
            )

            return response['output']['message']['content'][0]['text']

        except Exception as e:
            print(f"Bedrock error: {e}")
            return f"Sorry, I had an error: {str(e)}"