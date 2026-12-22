// anonymous, cookieless analytics for zsrobinson.com and my other sites.
//
// one file so every site shares the same settings. add it with:
//   <script async src="https://zsrobinson.com/rabbit.js"></script>
// then list the site below: this file does nothing on a site that isn't listed.
//
// nothing is stored in the browser: no cookies, no local or session storage.
// events go to posthog through rabbit.zsrobinson.com. there are no user
// profiles and no session recordings, and ip addresses aren't kept.
(function () {
  // public project token: it can send events and read nothing
  var TOKEN = "phc_uboP6POq6PrWyGwG2fyrmJ6vyP0tflbKqW9cNFxTZqF";
  var HOST = "https://rabbit.zsrobinson.com";

  // what each site sends. local development and preview deployments have
  // other hostnames, so they send nothing.
  //   open:   pageviews, speed, time on page, and clicks with the text and
  //           link of what was clicked. for sites that show only my content.
  //   masked: the same, but a click says only where it was and what kind of
  //           element it hit, and addresses are cut at the ?. for tools that
  //           show a visitor's own files, writing or name.
  var SITES = {
    "zsrobinson.com": "open",
    "terpoutages.zsrobinson.com": "open",
    "tweaklist.org": "masked",
    "hareware.zsrobinson.com": "masked",
    "batpu2.zsrobinson.com": "masked",
    "streetscape.zsrobinson.com": "masked",
    "kidpix.zsrobinson.com": "masked",
  };

  // sites where only some pages count. events from any other page are dropped.
  var ONLY = {
    // hareware's public tools. the editorial board's pages stay out.
    "hareware.zsrobinson.com": ["/generate", "/custom", "/magazine", "/print", "/words", "/email"],
  };

  var site = location.hostname.replace(/^www\./, "");
  var mode = SITES[site];
  if (!mode) return;
  var only = ONLY[site];

  function counted(path) {
    if (!only) return true;
    for (var i = 0; i < only.length; i++) {
      if (path === only[i] || path.indexOf(only[i] + "/") === 0) return true;
    }
    return false;
  }

  // posthog's standard loader: queues calls until the library arrives
  // prettier-ignore
  !function(t,e){var o,n,p,r;e.__SV||(window.posthog && window.posthog.__loaded)||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}p||((p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",p.onerror=function(){p=null},(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r));var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],Object.defineProperty(u,"toString",{configurable:!0,enumerable:!0,writable:!0,value:function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e}}),Object.defineProperty(u.people,"toString",{configurable:!0,enumerable:!0,writable:!0,value:function(){return u.toString(1)+".people (stub)"}}),o="init capture register register_once register_for_session unregister unregister_for_session getFeatureFlag getFeatureFlagResult isFeatureEnabled reloadFeatureFlags updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures on onFeatureFlags onSessionId getSurveys getActiveMatchingSurveys renderSurvey canRenderSurvey getNextSurveyStep identify setPersonProperties group resetGroups setPersonPropertiesForFlags resetPersonPropertiesForFlags setGroupPropertiesForFlags resetGroupPropertiesForFlags reset get_distinct_id getGroups get_session_id get_session_replay_url alias set_config startSessionRecording stopSessionRecording sessionRecordingStarted captureException loadToolbar get_property getSessionProperty createPersonProfile opt_in_capturing opt_out_capturing has_opted_in_capturing has_opted_out_capturing clear_opt_in_out_capturing debug".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);

  // cuts every address in an event: at the # on all sites, at the ? on masked ones
  var cut = mode === "masked" ? /[?#].*$/ : /#.*$/;
  function trim(value, depth) {
    if (!value || typeof value !== "object" || depth > 6) return;
    for (var key in value) {
      var item = value[key];
      if (typeof item === "string" && /^https?:\/\//.test(item)) {
        value[key] = item.replace(cut, "");
      } else if (key === "$heatmap_data" && item && typeof item === "object") {
        var byPage = {};
        for (var url in item) {
          var page = url.replace(cut, "");
          byPage[page] = (byPage[page] || []).concat(item[url]);
        }
        value[key] = byPage;
      } else {
        trim(item, depth + 1);
      }
    }
  }

  var options = {
    api_host: HOST,
    ui_host: "https://us.posthog.com",
    defaults: "2026-08-30",
    cookieless_mode: "always",
    person_profiles: "never",
    disable_session_recording: true,
    disable_surveys: true,
    // blanks the ids ad networks add to links (gclid, fbclid and so on)
    mask_personal_data_properties: true,
    // the part of an address after # never leaves the page: some of the tools
    // keep what you're working on there. masked sites also drop everything
    // after ?, which can hold what a visitor searched for.
    before_send: function (event) {
      if (!event || !event.properties) return event;
      if (!counted(event.properties.$pathname || location.pathname)) return null;
      // a pageview also describes the page before it, which may not count
      if (!counted(event.properties.$prev_pageview_pathname || location.pathname)) {
        for (var key in event.properties) {
          if (key.indexOf("$prev_pageview_") === 0) delete event.properties[key];
        }
      }
      trim(event.properties, 0);
      return event;
    },
  };

  if (mode === "masked") {
    options.mask_all_text = true;
    options.mask_all_element_attributes = true;
  }

  // heatmap data is sent in batches that can span two pages
  if (only) options.capture_heatmaps = false;

  window.posthog.init(TOKEN, options);
})();
