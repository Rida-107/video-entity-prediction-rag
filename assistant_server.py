import asyncio
import websockets
import json
import sys

sys.path.insert(0, '.')
from assistant_brain import AssistantBrain


class AvatarServer:
    def __init__(self):
        self.brain = AssistantBrain()

    def get_visemes(self, text):
        visemes = []
        vowels = 'AEIOU'
        for char in text.upper():
            if char in vowels:
                if char in 'AE':
                    visemes.append('Ah')
                elif char == 'I':
                    visemes.append('Ee')
                else:
                    visemes.append('Oh')
            elif char in 'MBP':
                visemes.append('M')
            elif char in 'NV':
                visemes.append('N')
            else:
                visemes.append('Rest')
        return visemes[:15] if visemes else ['Rest']

    def get_emotion(self, text):
        if any(w in text.lower() for w in ['hello', 'hi', 'hey']):
            return 'happy'
        elif any(w in text.lower() for w in ['bye', 'goodbye']):
            return 'sad'
        elif any(w in text.lower() for w in ['python', 'great', 'awesome']):
            return 'excited'
        return 'neutral'

    async def handle(self, websocket):
        try:
            async for message in websocket:
                data = json.loads(message)
                if data.get('type') == 'user_input':
                    user_text = data.get('text', '')
                    response = self.brain.get_response(user_text)
                    emotion = self.get_emotion(user_text)
                    visemes = self.get_visemes(response)

                    await websocket.send(json.dumps({
                        'type': 'response',
                        'text': response,
                        'visemes': visemes,
                        'emotion': emotion
                    }))
        except:
            pass


async def main():
    server = await websockets.serve(AvatarServer().handle, "localhost", 8765)
    print("🚀 Server started on ws://localhost:8765")
    await server.wait_closed()


if __name__ == "__main__":
    asyncio.run(main())