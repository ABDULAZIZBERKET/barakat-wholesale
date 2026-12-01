using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Barakat.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class UploadsController : ControllerBase
{
    private readonly IWebHostEnvironment _env;
    private readonly IHttpClientFactory _httpClientFactory;
    private static readonly string[] AllowedExtensions = [".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif", ".jfif", ".svg"];

    public UploadsController(IWebHostEnvironment env, IHttpClientFactory httpClientFactory)
    {
        _env = env;
        _httpClientFactory = httpClientFactory;
    }

    [Authorize]
    [HttpPost]
    [RequestSizeLimit(30_000_000)]
    public async Task<IActionResult> UploadImages([FromForm] List<IFormFile> files)
    {
        if (files == null || files.Count == 0)
            return BadRequest(new { message = "لم يتم اختيار أي صور / No files selected" });

        var cloudName = Environment.GetEnvironmentVariable("CLOUDINARY_CLOUD_NAME");
        var apiKey = Environment.GetEnvironmentVariable("CLOUDINARY_API_KEY");
        var apiSecret = Environment.GetEnvironmentVariable("CLOUDINARY_API_SECRET");
        bool useCloudinary = !string.IsNullOrWhiteSpace(cloudName) &&
                             !string.IsNullOrWhiteSpace(apiKey) &&
                             !string.IsNullOrWhiteSpace(apiSecret);

        var urls = new List<string>();

        if (useCloudinary)
        {
            var client = _httpClientFactory.CreateClient();
            client.Timeout = TimeSpan.FromSeconds(45);

            foreach (var file in files)
            {
                if (file.Length == 0) continue;
                var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
                if (string.IsNullOrEmpty(ext)) ext = ".jpg";
                if (!AllowedExtensions.Contains(ext)) continue;

                var timestamp = DateTimeOffset.UtcNow.ToUnixTimeSeconds().ToString();
                var folder = "barakat-wholesale";
                var toSign = $"folder={folder}&timestamp={timestamp}{apiSecret}";
                var signature = ComputeSha1Hex(toSign);

                using var content = new MultipartFormDataContent();
                await using var ms = new MemoryStream();
                await file.CopyToAsync(ms);
                var fileContent = new ByteArrayContent(ms.ToArray());
                content.Add(fileContent, "file", file.FileName);
                content.Add(new StringContent(apiKey!), "api_key");
                content.Add(new StringContent(timestamp), "timestamp");
                content.Add(new StringContent(folder), "folder");
                content.Add(new StringContent(signature), "signature");

                var res = await client.PostAsync($"https://api.cloudinary.com/v1_1/{cloudName}/image/upload", content);
                if (res.IsSuccessStatusCode)
                {
                    var body = await res.Content.ReadAsStringAsync();
                    using var doc = JsonDocument.Parse(body);
                    if (doc.RootElement.TryGetProperty("secure_url", out var urlProp))
                    {
                        var secureUrl = urlProp.GetString();
                        if (!string.IsNullOrWhiteSpace(secureUrl))
                            urls.Add(secureUrl);
                    }
                }
            }
        }
        else
        {
            var uploadDir = Path.Combine(_env.ContentRootPath, "wwwroot", "uploads");
            Directory.CreateDirectory(uploadDir);
            var baseUrl = $"{Request.Scheme}://{Request.Host}";

            foreach (var file in files)
            {
                if (file.Length == 0) continue;
                var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
                if (string.IsNullOrEmpty(ext)) ext = ".jpg";
                if (!AllowedExtensions.Contains(ext)) continue;

                var fileName = $"{DateTime.UtcNow:yyyyMMddHHmmss}-{Guid.NewGuid():N}{ext}";
                var fullPath = Path.Combine(uploadDir, fileName);

                await using var stream = new FileStream(fullPath, FileMode.Create);
                await file.CopyToAsync(stream);

                urls.Add($"{baseUrl}/uploads/{fileName}");
            }
        }

        if (urls.Count == 0)
            return BadRequest(new { message = "صيغة الصورة غير مدعومة أو تعذر الرفع / Upload failed" });

        return Ok(new { urls });
    }

    private static string ComputeSha1Hex(string input)
    {
        var hash = SHA1.HashData(Encoding.UTF8.GetBytes(input));
        var sb = new StringBuilder(hash.Length * 2);
        foreach (var b in hash) sb.Append(b.ToString("x2"));
        return sb.ToString();
    }
}
