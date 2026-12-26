import json, os, unittest, httpx
from unittest.mock import patch
from backend import sarvam

class SarvamContracts(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.requests = []
        self.reply = lambda req: httpx.Response(200, json={})
        def handle(req):
            self.requests.append(req)
            return self.reply(req)
        original = httpx.AsyncClient
        self.client_patch = patch("backend.sarvam.httpx.AsyncClient", side_effect=lambda **kw: original(transport=httpx.MockTransport(handle), **kw))
        self.key_patch = patch.dict(os.environ, {"SARVAM_API_KEY": "sk_TEST_SECRET"})
        self.client_patch.start(); self.key_patch.start()
        quota_patch = patch("backend.sarvam.admit")
        quota_patch.start(); self.addCleanup(quota_patch.stop)
        self.addCleanup(self.client_patch.stop); self.addCleanup(self.key_patch.stop)
    async def test_tts_contract(self):
        self.reply = lambda r: httpx.Response(200, json={"audios":["fake"]})
        self.assertEqual(await sarvam.speak("வணக்கம்","ta-IN"),"fake")
        payload=json.loads(self.requests[0].content)
        self.assertEqual(payload["language_code"],"ta-IN")
        self.assertNotIn("target_language_code",payload)
        self.assertEqual(payload["model"],"bulbul:v3")
        self.assertEqual(self.requests[0].url.path,"/text-to-speech")
    async def test_chat_contract(self):
        self.reply = lambda r: httpx.Response(200,json={"choices":[{"message":{"content":json.dumps({"explanation":"Evidence-based report","citations":["P1"]})}}]})
        self.assertEqual(await sarvam.explain({},"test",[]),{"explanation":"Evidence-based report","citations":["P1"]})
        p=json.loads(self.requests[0].content)
        self.assertEqual(self.requests[0].url.path,"/v1/chat/completions")
        self.assertEqual(p["model"],"sarvam-105b")
        self.assertIsNone(p["reasoning_effort"])
        self.assertEqual(p["max_tokens"],1000)
    async def test_chat_empty(self):
        self.reply=lambda r: httpx.Response(200,json={"choices":[{"message":{"content":None}}]})
        with self.assertRaisesRegex(sarvam.SarvamError,"no explanation"):
            await sarvam.explain({},"",[])
    async def test_translation_chunks(self):
        self.reply=lambda r: httpx.Response(200,json={"translated_text":json.loads(r.content)["input"]})
        content="Motor fault detected. "*140
        translated=await sarvam.translate(content,"en-IN","ta-IN")
        self.assertEqual(translated,content.strip())
        self.assertGreater(len(self.requests),2)
        for req in self.requests:
            p=json.loads(req.content)
            self.assertLess(len(p["input"]),1000)
            self.assertEqual(p["target_language_code"],"ta-IN")
            self.assertTrue(p["input"].endswith("."))
    async def test_same_language(self):
        self.assertEqual(await sarvam.translate("same","en-IN","en-IN"),"same")
        self.assertFalse(self.requests)
    async def test_stt_keyterms(self):
        self.reply=lambda r: httpx.Response(200,json={"transcript":"motor"})
        self.assertEqual(await sarvam.transcribe("clip.wav",b"audio","audio/wav","ta-IN"),"motor")
        body=self.requests[0].content.decode()
        self.assertIn('name="keyterms"',body)
        self.assertIn('"bearing"',body)
        self.assertIn("saaras:v4",body)
    async def test_stt_strips_mime_parameters(self):
        self.reply = lambda r: httpx.Response(200,json={"transcript":"motor"})
        for supplied, expected in [
            ("audio/webm;codecs=opus", "audio/webm"),
            ("audio/ogg; codecs=opus", "audio/ogg"),
            (" Audio/MP4 ; codecs=mp4a.40.2", "audio/mp4"),
            ("audio/wav", "audio/wav"),
        ]:
            self.assertEqual(await sarvam.transcribe("clip",b"original-audio",supplied,"en-IN"),"motor")
            body=self.requests[-1].content
            self.assertIn(("Content-Type: "+expected+"\r\n").encode(),body)
            self.assertNotIn(b"codecs=",body)
            self.assertIn(b"original-audio",body)
    async def test_redacts_errors(self):
        self.reply=lambda r: httpx.Response(402,json={"error":{"message":"Credits exhausted: sk_TEST_SECRET"}})
        with self.assertRaisesRegex(sarvam.SarvamError,"Credits exhausted") as ctx:
            await sarvam.speak("hi","en-IN")
        self.assertNotIn("sk_TEST_SECRET",str(ctx.exception))
    def test_hard_split(self):
        chunks=sarvam.split_text("x"*2500)
        self.assertTrue(all(len(c)<1000 for c in chunks))
        self.assertEqual("".join(chunks),"x"*2500)
