const axios = require('axios');
const {XMLParser, XMLBuilder, XMLValidator} = require("fast-xml-parser");
const express = require('express');
const childProcess = require('child_process');
const fs = require('fs');
const {program} = require('commander');
const {rimraf} = require("rimraf");


/**
 * This script will create redirects for the legacy documentation URLs to the new documentation URLs.
 * It will also create a "latest" alias for the latest version of the Framework and Server reference documentation.
 *
 * All redirects will be checked for 404 errors, and the script will fail if any of the redirects are invalid.
 */


program
    .version('0.0.1', '-v, --version')
    .usage('[OPTIONS]...')
    .option('-b --build', 'Trigger Full Antora build')
    .parse(process.argv);
const options = program.opts()

/**
 * The site maps to check for redirects. It will have two kind of mappings:
 * - Full replace mappings, which will replace the URL with the target URL
 * - Rewrite mappings, which will rebase the url to a different location
 */
const sitemaps = [
    fs.readFileSync("old-sitemap.xml", "utf-8"),
]

const additionalOverrides = {
    "/axoniq-playbook-main/main/": "/playbook/",
    "/axon-workflow-getting-started/": "/axon-workflow-getting-started/latest/",
    "/insights-server-reference/": "/insights-server-reference/latest/",
    // 5.0 used to be published without a version segment, as its version was "master"
    "/axon-framework-5-getting-started/": "/axon-framework-5-getting-started/latest/",
}
/**
 * The mappings for the redirects, in which each url that starts with the key will be rewritten.
 * For example, "/axon-framework/modeling" will be rewritten to "/axon-framework-reference/latest/modeling"
 */
const rewriteMappings = {
    "/axon-framework/": `/axon-framework-reference/latest/`,
    "/extensions/spring-amqp": "/amqp-extension-reference/latest",
    "/extensions/jgroups": "/jgroups-extension-reference/latest",
    "/extensions/jobrunrpro": "/jobrunr-pro-extension-reference/latest",
    "/extensions/kafka": "/kafka-extension-reference/latest",
    "/extensions/kotlin": "/kotlin-extension-reference/latest",
    "/extensions/mongo": "/mongodb-extension-reference/latest",
    "/extensions/reactor/reactive-gateways": "/reactor-extension-reference/latest/reactor-gateways",
    "/extensions/reactor": "/reactor-extension-reference/latest",
    "/extensions/spring-aot": "/spring-aot-extension-reference/latest",
    "/extensions/spring-cloud": "/spring-cloud-extension-reference/latest",
    "/extensions/tracing": "/tracing-extension-reference/latest",
    "/appendices/rdbms-tuning": "/axon-framework-reference/latest/tuning/rdbms-tuning",
    "/appendices/message-handler-tuning": "/message-handler-customization-guide/latest",
    "/appendices/meta-annotations": "/meta-annotations-guide/latest",
    "/appendices/identifier-generation": "/identifier-generation-guide/latest",
    "/appendices/query-reference": "/axon-server-query-language-guide/latest",
    "/axoniq-console-reference": "/axoniq-platform-reference"
}

/**
 * The mappings for the redirects, in which each url that starts with the key will be replaced with the target URL.
 * For example, "/architecture-overview" will be replaced with "https://www.axoniq.io/concepts/cqrs-and-event-sourcing"
 */
const fullReplaceMappings = {
    "/architecture-overview": "/home/",
    "/axon-server-introduction": "/home/",
    "/axon-server/": `/axon-server-reference/latest/`,
    "/release-notes/rn-axon-framework": `https://docs.axoniq.io/axon-framework-reference/latest/release-notes`,
    "/release-notes/rn-axon-server": `/axon-server-reference/latest/release-notes/`,
    "/release-notes/rn-extensions/rn-jgroups": "/jgroups-extension-reference/latest/release-notes/",
    "/release-notes/rn-extensions/rn-amqp": "/amqp-extension-reference/latest/release-notes/",
    "/release-notes/rn-extensions/rn-jobrunrpro": "/jobrunr-pro-extension-reference/latest/release-notes/",
    "/release-notes/rn-extensions/rn-multi-tenancy": "/multitenancy-extension-reference/latest/release-notes/",
    "/release-notes/rn-extensions/rn-kotlin": "/kotlin-extension-reference/latest/release-notes/",
    "/release-notes/rn-extensions/rn-kafka": "/kafka-extension-reference/latest/release-notes/",
    "/release-notes/rn-extensions/rn-mongo": "/mongodb-extension-reference/latest/release-notes/",
    "/release-notes/rn-extensions/rn-reactor": "/reactor-extension-reference/latest/release-notes/",
    "/release-notes/rn-extensions/rn-spring-aot": "/spring-aot-extension-reference/latest/release-notes/",
    "/release-notes/rn-extensions/rn-springcloud": "/spring-cloud-extension-reference/latest/release-notes/",
    // Redirect any unknown release notes to extension overview
    "/release-notes/rn-extensions": "/axon-framework-extensions/",
    // The quickstart no longer exists, redirect to the demo
    "/getting-started/quick-start": "/axon-framework-5-getting-started/latest/",
    "/axon-server/migration": `/axon-server-reference/latest/axon-server/migration`,
    '/bikerental-console-demo': `/axoniq-console-reference/`,

    // Old console documentation that is so out of date we redirect to reference
    "/axoniq-console-reference": "/axoniq-platform-reference",

    // this is really obsolete, so we redirect to old documentation
    "/axon-framework/upgrading-to-4-7": "/axon-framework-reference/4.13/upgrading-to-4-7/",
    // these pages have been restructures as part of the Axon 5 documentation rewrite. These are possibly the best redirects
    "/axon-framework/axon-framework-commands": "/axon-framework-reference/latest/commands",
    "/axon-framework/axon-framework-commands/modeling": "/axon-framework-reference/latest/commands",
    "/axon-framework/axon-framework-commands/modeling/aggregate": "/axon-framework-reference/latest/commands",
    "/axon-framework/axon-framework-commands/modeling/multi-entity-aggregates": "/axon-framework-reference/latest/commands",
    "/axon-framework/axon-framework-commands/modeling/state-stored-aggregates": "/axon-framework-reference/latest/commands",
    "/axon-framework/axon-framework-commands/modeling/aggregate-creation-from-another-aggregate": "/axon-framework-reference/latest/commands",
    "/axon-framework/axon-framework-commands/modeling/aggregate-polymorphism": "/axon-framework-reference/latest/commands",
    "/axon-framework/axon-framework-commands/modeling/conflict-resolution": "/axon-framework-reference/latest/commands",
    "/axon-framework/axon-framework-commands/command-dispatchers": "/axon-framework-reference/latest/commands",
    "/axon-framework/axon-framework-commands/command-handlers": "/axon-framework-reference/latest/commands",
    "/axon-framework/axon-framework-commands/infrastructure": "/axon-framework-reference/latest/commands",
    "/axon-framework/axon-framework-commands/configuration": "/axon-framework-reference/latest/commands",
    "/axon-framework/events/event-dispatchers": "/axon-framework-reference/latest/events/event-publishing",
    "/axon-framework/events/event-bus-and-event-store": "/axon-framework-reference/latest/events/infrastructure",
    "/axon-framework/queries/implementations": "/axon-framework-reference/latest/queries/query-handlers",
    "/axon-framework/testing/commands-events": "/axon-framework-reference/latest/testing",
    "/axon-framework/testing/sagas-1": "/axon-framework-reference/latest/testing",
    "/axon-framework/tuning/event-snapshots": "/axon-framework-reference/latest/tuning/snapshotting",
}

// Redirect all unknown URLs to the home page
const redirectFallback = "/home/"

/**
 * Antora won't let us use the actual version and a "latest" modifier in the URL on Github Pages.
 * This script will create a "latest" alias for the latest version of the components listed below.
 * This alias will redirect using a 301 to the actual version.
 *
 * The latest version is determined from the site manifest generated by the Atlas extension: the highest
 * numbered version (e.g. "5.4" or "v2026.1") that isn't marked as prerelease. Versions like "development"
 * or "main" are never considered.
 */
const latestComponents = [
    "axon-framework-reference",
    "axon-framework-5-getting-started",
    "axon-workflow-getting-started",
    "insights-server-reference",
    "message-handler-customization-guide",
    "meta-annotations-guide",
    "identifier-generation-guide",
    "dead-letter-queue-guide",
    "axon-server-reference",
    "amqp-extension-reference",
    "jgroups-extension-reference",
    "jobrunr-pro-extension-reference",
    "multitenancy-extension-reference",
    "kotlin-extension-reference",
    "kafka-extension-reference",
    "mongodb-extension-reference",
    "reactor-extension-reference",
    "spring-aot-extension-reference",
    "spring-cloud-extension-reference",
    "tracing-extension-reference",
    "axon-server-query-language-guide",
]

/**
 * Pins the "latest" alias of a component to a specific version, overriding the automatic detection.
 * Remove an entry once the component's own versioning (e.g. the prerelease flag in antora.yml) is correct.
 */
const pinnedLatestVersions = {}

/**
 * Components that have been removed from the site. Every page of every version they used to be published under
 * (including the unversioned and "latest" URLs) is redirected to the given target.
 */
const removedComponents = {
    "deadlines-guide": {
        versions: ["", "latest", "development", "4.10", "4.11", "4.12", "4.13", "5.0", "5.1", "5.2", "5.3"],
        pages: ["", "advanced/", "deciding/", "implementing/", "testing/"],
        target: "/axon-framework-reference/latest/migration/paths/deadlines/",
    },
}

const releasedVersionPattern = /^v?\d+(\.\d+)+$/

function determineLatestVersion(manifest, componentName) {
    const component = manifest.components[componentName]
    if (!component) {
        throw new Error(`Component ${componentName} not found in site manifest`)
    }
    const pinned = pinnedLatestVersions[componentName]
    if (pinned) {
        if (!component.versions[pinned]) {
            throw new Error(`Pinned latest version ${pinned} of ${componentName} not found in site manifest`)
        }
        return pinned
    }
    const latest = Object.entries(component.versions)
        .filter(([version, details]) => !details.prerelease && releasedVersionPattern.test(version))
        .map(([version]) => version)
        .sort((a, b) => b.localeCompare(a, undefined, {numeric: true}))[0]
    if (!latest) {
        throw new Error(`No released version found for ${componentName}`)
    }
    return latest
}

const app = express()
app.use(express.static('build/site'))
const server = app.listen(3001, () => {
    console.log(`Started serving files on port 3001!`)
})

const redirectTemplate = `
<!DOCTYPE html>
<meta charset="utf-8">
<script>location="__TARGET_FILE__"</script>
<meta http-equiv="refresh" content="0; url=__TARGET_FILE__">
<meta name="robots" content="noindex">
<title>Redirect Notice</title>
<h1>Redirect Notice</h1>
<p>The page you requested has been relocated to <a href="__TARGET_FILE__">__TARGET_FILE__</a>.</p>
`


String.prototype.padRight = function (len) {
    if (this.length >= len) {
        return this;
    }
    return this + " ".repeat(len - this.length);
}


const parser = new XMLParser();

async function run() {

    const baseUrlForChecks = "http://localhost:3001"
    if (options.build) {
        await rimraf("build")
        childProcess.execSync("npx antora playbook.yaml", {stdio: 'inherit'})
    }

    const manifest = JSON.parse(fs.readFileSync("build/site/site-manifest.json", "utf-8"))
    latestComponents.forEach(componentName => {
        const latestVersion = determineLatestVersion(manifest, componentName)
        // Use the version's URL rather than its name, as the folder may differ from the version name
        const versionFolder = manifest.components[componentName].versions[latestVersion].url
            .replace(/^\//, "").replace(/\/$/, "")
        console.log(`Generating latest urls for ${componentName} now, pointing to ${latestVersion}${pinnedLatestVersions[componentName] ? " (pinned)" : ""}`)
        fs.readdirSync(`build/site/${versionFolder}`, {recursive: true}).forEach(v => {
            if (v.endsWith(".html")) {
                console.log("Generating latest redirect for " + v)
                const folderName = v.replaceAll("index.html", "");
                fs.mkdirSync(`build/site/${componentName}/latest/${folderName}`, {recursive: true})
                fs.writeFileSync(`build/site/${componentName}/latest/${v}`, redirectTemplate.replaceAll("__TARGET_FILE__", `/${versionFolder}/` + folderName))
            }
        })
    })


    async function checkUrlStatus(url) {
        let fullUrl = url
        if (url.startsWith("/")) {
            fullUrl = baseUrlForChecks + url
        }

        return await axios.get(fullUrl).then(response => {
            return response.status
        }).catch(error => {
            return error.response?.status ?? -1
        })
    }

    function determineRedirectUrlBasedOnMappings(url) {
        for (const [from, to] of Object.entries(fullReplaceMappings)) {
            if (url.startsWith(from)) {
                return to
            }
        }

        for (const [from, to] of Object.entries(rewriteMappings)) {
            if (url.startsWith(from)) {
                return url.replaceAll(from, to)
            }
        }

        return redirectFallback
    }

    const createRedirect = (oldUrl, newUrl) => {
        const fileContent = redirectTemplate.replaceAll("__TARGET_FILE__", newUrl)
        const path = "build/site" + oldUrl;
        const fileName = path + "/index.html";
        if (fs.existsSync(fileName)) {
            console.log("no need to create redirect for " + oldUrl + " => " + newUrl + " in " + path)
            return
        }
        fs.mkdir(path, {recursive: true}, (err) => {
            if (err) {
                console.error("Error creating directory: ", err)
            } else {
                fs.writeFileSync(fileName, fileContent)
                console.log("Created redirect for " + oldUrl + " => " + newUrl + " in " + path)
            }
        })
    }

    for (const sitemap of sitemaps) {
        const allUrls = parser.parse(sitemap).urlset.url
            .map(url => url.loc.split("/reference-guide")[1])
            .filter(url => url !== "/")
            .map(url => ({url, redirect: determineRedirectUrlBasedOnMappings(url)}))

        let invalidUrls = []
        for (const url of allUrls) {
            const status = await checkUrlStatus(url.redirect);
            if (status !== 200) {
                invalidUrls.push({...url, status})
            }
            console.log(url.url.padRight(100), "=>", url.redirect.padRight(100), " => ", status)
        }

        if (invalidUrls.length > 0) {
            console.error("Invalid urls found:")
            invalidUrls.forEach(url => {
                console.error(url.url + " => " + url.redirect + " => " + url.status)
            })
            process.exitCode = 1
            process.exit()
        }

        console.log("All urls are valid")
        allUrls.forEach(url => {
            createRedirect("/reference-guide" + url.url, url.redirect)
        })
    }

    Object.keys(additionalOverrides).forEach(oldUrl => {
        createRedirect(oldUrl, additionalOverrides[oldUrl])
    })

    for (const [componentName, {versions, pages, target}] of Object.entries(removedComponents)) {
        const status = await checkUrlStatus(target)
        if (status !== 200) {
            console.error(`Invalid redirect target for removed component ${componentName}: ${target} => ${status}`)
            process.exitCode = 1
            process.exit()
        }
        versions.forEach(version => pages.forEach(page => {
            const oldUrl = [`/${componentName}`, version, page].filter(Boolean).join("/").replace(/\/+$/, "") + "/"
            createRedirect(oldUrl, target)
        }))
    }

    server.close()

}

run()
