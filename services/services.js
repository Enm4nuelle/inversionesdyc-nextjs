import JsonData from "../data/data.json";

// Llama a una Edge Function de Supabase.
// Se usa fetch directo (y no supabase-js) porque la función tiene desactivado
// "Enforce JWT verification": no hace falta enviar la anon key, y así el navegador
// solo manda la cabecera "Content-Type", que es la única que la función permite por CORS.
//
// - functionName: nombre de la función en Supabase (ej. "registrar-reclamo")
// - body: objeto que se envía como JSON
//
// Devuelve la respuesta de la función si todo salió bien.
// Si falla, lanza un Error con:
//   - message: mensaje general devuelto por la función (o uno genérico)
//   - errores: lista de errores de validación (si los hubo)
export const callSupabaseFunction = async (functionName, body) => {
    const response = await fetch(`${JsonData.urlSupabaseFunctions}/${functionName}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });

    let data = null;
    try {
        data = await response.json();
    } catch {
        data = null;
    }

    if (!response.ok || !data || !data.ok) {
        const error = new Error((data && data.error) || "No se pudo completar la solicitud.");
        error.errores = (data && data.errores) || [];
        throw error;
    }
    return data;
};

//Lógica para el envío de formularios al CRM de ASPEM
const CRM_FORMULARIO_URL = "https://api.premiumevents.pe/api/web/formulario";

export const enviarAlCrm = async (formulario, formData) => {
    const datos = new FormData();
    for (const [clave, valor] of formData.entries()) {
        if (clave !== "access_key") datos.append(clave, valor);
    }
    datos.append("formulario", formulario);
    try {
        const response = await fetch(CRM_FORMULARIO_URL, { method: "POST", body: datos });
        const data = await response.json();
        if (!data.success) console.error("Error CRM:", data);
        return Boolean(data.success);
    } catch (error) {
        console.error("Error enviando al CRM:", error);
        return false;
    }
};

// Doble registro (la primera semana): CRM y Web3Forms a la vez. Vale con que uno lo reciba.
export const enviarDoble = async (formulario, formData) => {
    const web3 = fetch("https://api.web3forms.com/submit", { method: "POST", body: formData })
        .then((r) => r.json()).then((d) => Boolean(d.success)).catch(() => false);
    const [crm, web3forms] = await Promise.all([enviarAlCrm(formulario, formData), web3]);
    return crm || web3forms;
};