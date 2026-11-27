import http from "http";
import fs from "fs";
import path from "path";
import assert from "assert";

function makeRequest(
  method: "GET" | "POST" | "DELETE" | "PATCH",
  urlPath: string,
  body?: any
): Promise<{ status: number; data: any }> {
  return new Promise((resolve, reject) => {
    const dataStr = body ? JSON.stringify(body) : "";
    const req = http.request(
      {
        host: "localhost",
        port: 3000,
        path: urlPath,
        method,
        headers: body
          ? {
              "Content-Type": "application/json",
              "Content-Length": Buffer.byteLength(dataStr),
            }
          : {},
      },
      (res) => {
        let responseBody = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => (responseBody += chunk));
        res.on("end", () => {
          try {
            const parsed = responseBody ? JSON.parse(responseBody) : {};
            resolve({ status: res.statusCode || 0, data: parsed });
          } catch (e) {
            resolve({ status: res.statusCode || 0, data: responseBody });
          }
        });
      }
    );
    req.on("error", reject);
    if (body) {
      req.write(dataStr);
    }
    req.end();
  });
}

async function runE2EPhotosynthesisTest() {
  console.log("=== INICIANDO PRUEBA E2E DE FOTOSÍNTESIS BÁSICA ===");

  let tempCourseId = "";
  let tempUnitId = "";
  let tempLessonId = "";
  let tempPackageId = "";
  let tempSessionId = "";

  try {
    // 1. Confirmar que Publicidad está en el servidor
    console.log("- Verificando cursos existentes...");
    const coursesRes = await makeRequest("GET", "/api/courses");
    assert.strictEqual(coursesRes.status, 200);
    const courses = coursesRes.data;
    console.log(`  [OK] Cursos encontrados en Supabase: ${courses.map((c: any) => c.title).join(", ")}`);
    
    const publicidadCourse = courses.find((c: any) => c.title.toLowerCase().includes("publicidad"));
    assert.ok(publicidadCourse, "El curso Publicidad debe existir");
    console.log(`  [OK] Curso Publicidad ID: ${publicidadCourse.id}`);

    // Obtener jerarquía de Publicidad para confirmar que tiene lecciones
    const hierarchyRes = await makeRequest("GET", `/api/courses/${publicidadCourse.id}/hierarchy`);
    assert.strictEqual(hierarchyRes.status, 200);
    const publicidadUnits = hierarchyRes.data.units || [];
    let publicidadLessonsCount = 0;
    for (const u of publicidadUnits) {
      publicidadLessonsCount += (u.lessons || []).length;
    }
    console.log(`  [OK] Curso Publicidad tiene ${publicidadUnits.length} unidades y ${publicidadLessonsCount} lecciones.`);
    assert.strictEqual(publicidadLessonsCount, 4, "Publicidad debe conservar exactamente sus 4 lecciones");

    // 2. Crear curso temporal Ciencia — Fotosíntesis básica
    console.log("- Creando curso temporal 'Ciencia — Fotosíntesis básica'...");
    const createCourseRes = await makeRequest("POST", "/api/courses", {
      title: "Ciencia — Fotosíntesis básica",
      description: "Curso temporal de fotosíntesis para validación"
    });
    assert.strictEqual(createCourseRes.status, 201);
    tempCourseId = createCourseRes.data.id;
    console.log(`  [OK] Curso temporal creado con ID: ${tempCourseId}`);

    // 3. Crear Unidad 1
    console.log("- Creando unidad temporal...");
    const createUnitRes = await makeRequest("POST", `/api/courses/${tempCourseId}/units`, {
      title: "Unidad 1"
    });
    assert.strictEqual(createUnitRes.status, 201);
    tempUnitId = createUnitRes.data.id;
    console.log(`  [OK] Unidad creada con ID: ${tempUnitId}`);

    // 4. Crear Lección 1 Fotosíntesis y producción de energía
    console.log("- Creando lección temporal...");
    const createLessonRes = await makeRequest("POST", `/api/units/${tempUnitId}/lessons`, {
      title: "1 Fotosíntesis y producción de energía"
    });
    assert.strictEqual(createLessonRes.status, 201);
    tempLessonId = createLessonRes.data.id;
    console.log(`  [OK] Lección creada con ID: ${tempLessonId}`);

    // 5. Cargar material fuente y extraer conocimiento (llamada de IA)
    console.log("- Subiendo material fuente e iniciando extracción de conocimiento...");
    const materialText = "La fotosíntesis es el proceso mediante el cual las plantas, las algas y algunas bacterias transforman la energía de la luz en energía química. Ocurre principalmente en los cloroplastos de las células vegetales. La clorofila absorbe la luz y participa en las reacciones que utilizan agua y dióxido de carbono para formar glucosa y liberar oxígeno. La fase luminosa captura energía y produce moléculas energéticas; el ciclo de Calvin utiliza esa energía para fijar carbono. La disponibilidad de luz, agua, dióxido de carbono y temperatura influye en la velocidad del proceso. La fotosíntesis sostiene gran parte de las cadenas alimentarias porque convierte energía solar en materia orgánica.";
    
    const startTimeMaterial = Date.now();
    const uploadMaterialRes = await makeRequest("POST", `/api/lessons/${tempLessonId}/materials`, {
      fileName: "fotosintesis.txt",
      fileType: "text/plain",
      textContent: materialText
    });
    const materialDuration = ((Date.now() - startTimeMaterial) / 1000).toFixed(2);
    
    assert.strictEqual(uploadMaterialRes.status, 200, `Fallo en subida: ${JSON.stringify(uploadMaterialRes.data)}`);
    console.log(`  [OK] Material subido y analizado con éxito en ${materialDuration}s.`);
    console.log(`  [OK] Conceptos locales extraídos: ${(uploadMaterialRes.data.lesson.knowledgeItems || []).length}`);

    // 6. Generar paquete de estudio (llamada de IA)
    console.log("- Generando paquete de estudio de la lección (llamada de IA)...");
    const startTimePkg = Date.now();
    const generatePkgRes = await makeRequest("POST", `/api/lessons/${tempLessonId}/study-package/generate`);
    const pkgDuration = ((Date.now() - startTimePkg) / 1000).toFixed(2);
    
    assert.strictEqual(generatePkgRes.status, 200, `Fallo en generación de paquete: ${JSON.stringify(generatePkgRes.data)}`);
    assert.strictEqual(generatePkgRes.data.success, true);
    assert.strictEqual(generatePkgRes.data.studyPackage.status, "ready");
    tempPackageId = generatePkgRes.data.studyPackage.id;
    console.log(`  [OK] Paquete generado exitosamente en ${pkgDuration}s. ID: ${tempPackageId}`);

    // 7. Validar contenidos (Guía, Flashcards, Quiz, Arcade)
    console.log("- Validando contenidos del paquete de fotosíntesis...");
    const pkgRes = await makeRequest("GET", `/api/lessons/${tempLessonId}/study-package`);
    assert.strictEqual(pkgRes.status, 200);
    assert.strictEqual(pkgRes.data.status, "ready");
    
    const studyPkg = pkgRes.data.studyPackage;
    const guideEntries = studyPkg.guideEntries || [];
    const activities = studyPkg.activities || [];
    
    console.log(`  - Cantidad de conceptos en guía: ${guideEntries.length}`);
    console.log(`  - Cantidad de actividades didácticas: ${activities.length}`);

    assert.ok(guideEntries.length > 0, "La guía debe contener conceptos");
    assert.ok(activities.length > 0, "Debe contener actividades");

    // Verificar palabras clave exclusivas del tema
    const guideText = JSON.stringify(guideEntries).toLowerCase();
    const activitiesText = JSON.stringify(activities).toLowerCase();
    
    const keyWords = ["fotosíntesis", "cloroplasto", "clorofila", "glucosa", "oxígeno", "carbono"];
    console.log("- Buscando palabras clave de Fotosíntesis en guía y actividades...");
    let foundKeywordsCount = 0;
    for (const kw of keyWords) {
      const foundInGuide = guideText.includes(kw);
      const foundInAct = activitiesText.includes(kw);
      console.log(`  * Palabra '${kw}': en guía = ${foundInGuide}, en actividades = ${foundInAct}`);
      if (foundInGuide || foundInAct) {
        foundKeywordsCount++;
      }
    }
    
    assert.ok(foundKeywordsCount >= 3, "Debe encontrar al menos 3 palabras clave del tema fotosíntesis");
    
    // Verificar que no haya palabras del curso Publicidad
    const forbiddenWords = ["publicidad", "whisky", "j&b", "brief", "marketing", "mercado"];
    console.log("- Verificando ausencia de conceptos de Publicidad en el paquete de fotosíntesis...");
    for (const fw of forbiddenWords) {
      assert.ok(!guideText.includes(fw), `No debe aparecer la palabra '${fw}' en la guía`);
      assert.ok(!activitiesText.includes(fw), `No debe aparecer la palabra '${fw}' en las actividades`);
    }
    console.log("  [OK] Contenidos del paquete validados y 100% aislados de Publicidad.");

    // 8. Abrir sesión de estudio y probar Tutor Spark.E
    console.log("- Creando sesión de estudio...");
    const createSessionRes = await makeRequest("POST", `/api/lessons/${tempLessonId}/study-session`);
    assert.strictEqual(createSessionRes.status, 200);
    assert.strictEqual(createSessionRes.data.success, true);
    const session = createSessionRes.data.session;
    tempSessionId = session.id;
    console.log(`  [OK] Sesión de estudio creada con ID: ${tempSessionId}`);

    console.log("- Probando Tutor Spark.E con contexto de fotosíntesis...");
    const tutorChatRes = await makeRequest("POST", "/api/tutor/chat", {
      documentTitle: "Fotosíntesis Básica",
      documentContext: materialText,
      userMessage: "Hola, ¿cuál es la función de la clorofila?",
      explanationMode: "socratic",
      history: [],
      studyContextRequest: {
        courseId: tempCourseId,
        lessonId: tempLessonId,
        packageId: tempPackageId,
        session: session
      }
    });
    // Debe responder 200 OK and la respuesta de IA debe ser sobre el tema
    assert.strictEqual(tutorChatRes.status, 200, `Fallo en Tutor Chat: ${JSON.stringify(tutorChatRes.data)}`);
    console.log(`  [OK] Respuesta de Tutor Spark.E: ${tutorChatRes.data.reply.slice(0, 120)}...`);
    const replyLower = tutorChatRes.data.reply.toLowerCase();
    assert.ok(
      replyLower.includes("clorofila") || replyLower.includes("luz") || replyLower.includes("planta") || replyLower.includes("energía") || replyLower.includes("proceso"),
      "La respuesta del tutor debe hablar del tema consultado"
    );

    // 9. Probar learning state (Estadísticas y Plan de estudio)
    console.log("- Consultando learning-state del curso de fotosíntesis...");
    const learningStateRes = await makeRequest("GET", `/api/courses/${tempCourseId}/learning-state`);
    assert.strictEqual(learningStateRes.status, 200);
    const state = learningStateRes.data;
    assert.strictEqual(state.courseId, tempCourseId);
    assert.strictEqual(state.practice.metrics.totalKnowledgeItemCount, guideEntries.length);
    console.log(`  [OK] Learning state leído sin bloqueos. Conceptos: ${state.practice.metrics.totalKnowledgeItemCount}`);

    // 10. Recargar el navegador (simular una nueva consulta) y verificar que el paquete sigue ready
    console.log("- Recargando y verificando que el paquete sigue 'ready'...");
    const reloadPkgRes = await makeRequest("GET", `/api/lessons/${tempLessonId}/study-package`);
    assert.strictEqual(reloadPkgRes.status, 200);
    assert.strictEqual(reloadPkgRes.data.status, "ready");
    console.log("  [OK] El paquete de la lección sigue 'ready' tras la recarga.");

    // 11. Confirmar que Publicidad conserva sus 4 lecciones
    console.log("- Confirmando que el curso 'Publicidad' sigue intacto...");
    const checkPublicidadRes = await makeRequest("GET", `/api/courses/${publicidadCourse.id}/hierarchy`);
    assert.strictEqual(checkPublicidadRes.status, 200);
    const publicidadLessonsCountAfter = (checkPublicidadRes.data.units || []).reduce((acc: number, u: any) => acc + (u.lessons || []).length, 0);
    assert.strictEqual(publicidadLessonsCountAfter, 4, "Publicidad debe mantener sus 4 lecciones originales");
    console.log("  [OK] El curso de Publicidad sigue 100% intacto.");

  } finally {
    // 12. Eliminar el curso temporal (Capturar error de forma controlada para el informe)
    if (tempCourseId) {
      console.log("- Intentando eliminar curso temporal...");
      const deleteRes = await makeRequest("DELETE", `/api/courses/${tempCourseId}`);
      if (deleteRes.status === 200) {
        console.log("  [OK] Curso temporal eliminado con éxito.");
      } else {
        console.warn(`  [ATENCIÓN] Falló la eliminación del curso temporal: Status = ${deleteRes.status}`);
        console.warn(`  [DETALLE DEL ERROR]: ${JSON.stringify(deleteRes.data)}`);
      }
    }
  }

  console.log("\n=== PRUEBA E2E DE FOTOSÍNTESIS COMPLETADA CON ÉXITO ===");
}

runE2EPhotosynthesisTest()
  .then(() => {
    try {
      fs.unlinkSync(__filename);
      console.log("- Script temporal runPhotosynthesisTest.ts auto-eliminar exitoso.");
    } catch (e) {}
  })
  .catch((err) => {
    console.error("\n[FALLO EN PRUEBA E2E DE FOTOSÍNTESIS]:", err);
    try {
      fs.unlinkSync(__filename);
    } catch (e) {}
    process.exit(1);
  });
