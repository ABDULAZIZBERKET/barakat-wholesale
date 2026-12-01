using System.Text.Json;
using Microsoft.AspNetCore.Mvc;

namespace Barakat.Api.Controllers;

public record TranslateRequest(string Text, string From = "ar", string To = "en");

[ApiController]
[Route("api/[controller]")]
public class TranslateController : ControllerBase
{
    private readonly IHttpClientFactory _httpClientFactory;

    public TranslateController(IHttpClientFactory httpClientFactory)
    {
        _httpClientFactory = httpClientFactory;
    }

    [HttpPost]
    public async Task<IActionResult> Translate([FromBody] TranslateRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.Text))
            return Ok(new { translatedText = "" });

        var text = req.Text.Trim();
        var client = _httpClientFactory.CreateClient();
        client.Timeout = TimeSpan.FromSeconds(6);

        // 1. Primary: Google Translate public GTX endpoint (fast & very accurate for Arabic fashion terms)
        try
        {
            var gUrl = $"https://translate.googleapis.com/translate_a/single?client=gtx&sl={Uri.EscapeDataString(req.From)}&tl={Uri.EscapeDataString(req.To)}&dt=t&q={Uri.EscapeDataString(text)}";
            var gRes = await client.GetStringAsync(gUrl);
            using var doc = JsonDocument.Parse(gRes);
            var segments = doc.RootElement[0];
            var combined = "";
            foreach (var seg in segments.EnumerateArray())
            {
                if (seg.GetArrayLength() > 0 && seg[0].ValueKind == JsonValueKind.String)
                    combined += seg[0].GetString();
            }
            if (!string.IsNullOrWhiteSpace(combined))
                return Ok(new { translatedText = combined.Trim() });
        }
        catch
        {
            // Fall through to secondary free provider
        }

        // 2. Fallback: MyMemory free translation API
        try
        {
            var mmUrl = $"https://api.mymemory.translated.net/get?q={Uri.EscapeDataString(text)}&langpair={Uri.EscapeDataString(req.From)}|{Uri.EscapeDataString(req.To)}";
            var mmRes = await client.GetStringAsync(mmUrl);
            using var doc = JsonDocument.Parse(mmRes);
            var translated = doc.RootElement.GetProperty("responseData").GetProperty("translatedText").GetString();
            if (!string.IsNullOrWhiteSpace(translated))
                return Ok(new { translatedText = translated.Trim() });
        }
        catch
        {
            // Return original text if completely offline
        }

        return Ok(new { translatedText = text });
    }
}
