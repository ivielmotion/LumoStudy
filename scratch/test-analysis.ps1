$body = @{
    lessonId = "test-123"
    fileName = "test_lesson.txt"
    textContent = "Fundamentos de la publicidad. La publicidad conceptual es aquella que se basa en una gran idea y busca conectar emocionalmente con el consumidor mediante una historia o narrativa. Por ejemplo, la campaña de J&B Whiskey que buscaba incluir a personas que tradicionalmente no consumían whisky, diversificando la audiencia mediante experiencias tangibles. Por otro lado, la publicidad retail se centra principalmente en el precio y el volumen, mostrando ofertas de forma muy destacada. A diferencia de las anteriores, la publicidad nativa se integra de forma natural en el formato editorial como si fuera un artículo de prensa o blog."
} | ConvertTo-Json

$response = Invoke-RestMethod -Uri "http://localhost:3000/api/test/lesson-analysis" -Method Post -Body $body -ContentType "application/json; charset=utf-8"
$response | ConvertTo-Json -Depth 10
