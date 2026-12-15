import com.google.gson.JsonObject
import com.google.gson.JsonParser
import com.google.gson.Gson
import java.io.File

// Read one event at a time, retaining only the latest complete draft per game.
// Never copy the licensed event stream into the web distribution.
fun main(args: Array<String>) {
    require(args.size == 2) { "Supply an events.jsonl path (or - for stdin) and an output JSON path." }
    val latest = linkedMapOf<String, JsonObject>()
    val reader = if (args[0] == "-") System.`in`.bufferedReader() else File(args[0]).bufferedReader()
    reader.useLines { lines ->
        lines.filter { it.isNotBlank() }.forEach { line ->
            if (line.contains("\"events\"") && !line.contains("grid-started-feed") &&
                !line.contains("\"includesFullState\":true") && !line.contains("\"includesFullState\": true")) return@forEach
            val envelope = JsonParser.parseString(line).asJsonObject
            val events = envelope.getAsJsonArray("events") ?: com.google.gson.JsonArray().apply { add(envelope) }
            for (entry in events) {
                val event = entry.asJsonObject
                val series = envelope["seriesId"]?.asString
                if (series != null && event["type"]?.asString == "grid-started-feed") latest.keys.removeIf { it.startsWith("$series/") }
                if (event["includesFullState"]?.asBoolean == false) continue
                val state = event.getAsJsonObject("seriesState")
                    ?: event.getAsJsonObject("data")?.getAsJsonObject("seriesState") ?: event
                val id = state["id"] ?: envelope["seriesId"] ?: continue
                if (state.has("games") && (state["valid"]?.asBoolean == false || state["finished"]?.asBoolean == false)) {
                    latest.keys.removeIf { it.startsWith(id.asString + "/") }
                    continue
                }
                for (item in state.getAsJsonArray("games") ?: com.google.gson.JsonArray()) {
                    val game = item.asJsonObject
                    val actions = game.getAsJsonArray("draftActions") ?: continue
                    if (actions.count { it.asJsonObject["type"]?.asString?.contains("pick", true) == true } != 10) continue
                    val reduced = JsonObject()
                    for (key in listOf("id","sequenceNumber","startedAt","patch","titleVersion","finished","forfeited","draftActions","teams")) {
                        if (game.has(key)) reduced.add(key, game[key])
                    }
                    val snapshot = JsonObject()
                    snapshot.add("id",id)
                    for (key in listOf("teams","startedAt","patch")) if (state.has(key)) snapshot.add(key, state[key])
                    snapshot.add("games",com.google.gson.JsonArray().apply { add(reduced) })
                    latest[id.asString + "/" + (game["id"] ?: game["sequenceNumber"]).asString] = snapshot
                }
            }
        }
    }
    require(latest.isNotEmpty()) { "No complete GRID drafts found. Check the seriesState.games[].draftActions field." }
    val target = File(args[1])
    require(!target.exists()) { "Choose a new output filename to avoid overwriting a previous export." }
    target.parentFile?.mkdirs()
    target.writer().use { Gson().toJson(latest.values, it) }
    println("Extracted ${latest.size} complete game drafts")
}

