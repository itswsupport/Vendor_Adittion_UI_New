// VAS UI (Vendor_Adittion_UI) — build, scan and deploy the Next.js container.
//
// Mirrors the AMS UI pipeline: one --no-cache image build, a check that the /vas/api proxy is
// baked into the image, Trivy scans, a port preflight before the deploy, and a health check of
// the login page plus the /vas/api proxy to the VAS backend (vas-backend on vas-net).

pipeline {
  agent any

  triggers {
    githubPush()
  }

  environment {
    RECIPIENTS = 'ruchatest4@gmail.com'
    CONTAINER_NAME = 'ui-vas'
    IMAGE_NAME = 'vas-ui'
    TAG = "${env.BUILD_NUMBER}"

    // Host port published for the container's Next server (3000 inside). Must not clash with the
    // TMS UI (3022), the AMS UI (3023) or anything else on the server — the Deploy preflight
    // below fails the build rather than take over a port that is already in use.
    HOST_PORT = '3024'

    // The app lives under /vas (basePath in next.config.mjs). Pages are checked with a trailing
    // slash because next.config.mjs sets trailingSlash: true — /vas/Login is a 308 and only
    // /vas/Login/ answers 200.
    BASE_PATH = '/vas'
    LOGIN_PAGE = '/vas/Login/'

    // What the browser calls (relative, same-origin) — the default in src/config/api.js. The
    // Next rewrite proxies it to the backend and adds its /vendor context path:
    //   /vas/api/employees/  ->  vas-backend:8094/vendor/employees/
    API_BASE_PATH = '/vas/api'

    // The VAS Spring backend (Vendor_add_new) as seen from INSIDE the UI container:
    //   vas-backend  the backend's container name — must match its own deploy
    //   8094         the port INSIDE that container (server.port), NOT the host port
    // No context path and no trailing slash (next.config.mjs adds /vendor). Baked in at BUILD
    // time (frozen into .next/routes-manifest.json), so changing it is a rebuild.
    BACKEND_ORIGIN = 'http://vas-backend:8094'

    // "local" = the app's own /vas/Login page. Switch to "portal" when VAS is opened from the
    // REPL portal only (then /vas/login_check/?emp_code=… is the way in).
    LOGIN_MODE = 'local'

    // Both containers join this network so 'vas-backend' resolves; the default bridge has no
    // container-name DNS. Whichever pipeline runs first creates it.
    DOCKER_NETWORK = 'vas-net'

    // Trivy configuration
    TRIVY_SEVERITY = 'CRITICAL,HIGH'
    TRIVY_EXIT_CODE = '0'             // Set to '1' to fail build on vulnerabilities
  }

  options {
    timeout(time: 45, unit: 'MINUTES')
    timestamps()
    // Two builds deploying at once would race over the same container name and port.
    disableConcurrentBuilds()
    buildDiscarder(logRotator(numToKeepStr: '15'))
  }

  stages {
    stage('Checkout Code') {
      steps {
        // Reuse the job's own SCM settings (repo, branch and the credential) instead of
        // repeating them here.
        checkout scm
        script {
          env.GIT_SHA = sh(script: 'git rev-parse --short HEAD', returnStdout: true).trim()
        }
        echo "Building ${env.IMAGE_NAME}:${env.TAG} from ${env.GIT_SHA}"
        echo "Backend: ${env.BACKEND_ORIGIN}  API: ${env.API_BASE_PATH}  Base path: ${env.BASE_PATH}"
      }
    }

    stage('Build Docker Image') {
      // ONE build with --no-cache, as the AMS UI does: the build never leans on a cached layer
      // that a `docker image prune` (this job's or another job's on the same server) may delete
      // mid-build — the cause of "failed to export layer ... lease does not exist". A broken Next
      // compile still fails here, inside `npm run build`.
      //
      // retry(2): if the server's Docker fails once while saving a layer, the build is tried
      // again instead of failing the deploy. A real compile error fails both tries.
      steps {
        retry(2) {
          sh '''
            docker build --no-cache \
              --build-arg BACKEND_URL=${BACKEND_ORIGIN} \
              --build-arg NEXT_PUBLIC_API_BASE_URL=${API_BASE_PATH} \
              --build-arg NEXT_PUBLIC_BASE_PATH=${BASE_PATH} \
              --build-arg NEXT_PUBLIC_LOGIN_MODE=${LOGIN_MODE} \
              -t ${IMAGE_NAME}:latest -t ${IMAGE_NAME}:${TAG} .
          '''
        }
      }
    }

    stage('Verify Build') {
      // Everything above is baked in at build time, so check it actually landed in the image
      // before deploying it:
      //   server.js            the standalone entry point the container runs
      //   basePath             /vas — every page and the help manual live under it
      //   rewrite destination  the /vas/api proxy, frozen into routes-manifest.json — a wrong
      //                        BACKEND_ORIGIN can only be fixed by rebuilding
      steps {
        sh '''
          docker run --rm --entrypoint node ${IMAGE_NAME}:${TAG} -e "
            const fs = require('fs');
            if (!fs.existsSync('/app/server.js')) {
              console.error('server.js is missing — the standalone build did not land in the image');
              process.exit(1);
            }
            const m = require('/app/.next/routes-manifest.json');
            if (m.basePath !== '${BASE_PATH}') {
              console.error('basePath is ' + JSON.stringify(m.basePath) + ', expected ${BASE_PATH}');
              process.exit(1);
            }
            const rw = m.rewrites || [];
            const all = Array.isArray(rw) ? rw : [].concat(rw.beforeFiles || [], rw.afterFiles || [], rw.fallback || []);
            const proxy = all.find(r => (r.destination || '').startsWith('${BACKEND_ORIGIN}/vendor'));
            if (!proxy) {
              console.error('no rewrite points at ${BACKEND_ORIGIN}/vendor — found: ' + JSON.stringify(all.map(r => r.destination)));
              process.exit(1);
            }
            if (!proxy.source.startsWith('${API_BASE_PATH}')) {
              console.error('rewrite source is ' + proxy.source + ', expected it to start with ${API_BASE_PATH}');
              process.exit(1);
            }
            console.log('manifest OK: basePath ' + m.basePath + ', proxy ' + proxy.source + ' -> ' + proxy.destination);
          "
        '''
      }
    }

    stage('Trivy FS Scan') {
      steps {
        script {
          echo "Running Trivy Filesystem Scan for vulnerabilities..."
          sh '''
            trivy fs --format table \
              --severity ${TRIVY_SEVERITY} \
              --exit-code ${TRIVY_EXIT_CODE} \
              --scanners vuln,secret,misconfig \
              . > trivy-fs-report.txt 2>&1 || true

            trivy fs --format json \
              --severity ${TRIVY_SEVERITY} \
              --output trivy-fs-report.json \
              --scanners vuln,secret,misconfig \
              . || true

            echo "=== Trivy FS Scan Results ==="
            cat trivy-fs-report.txt || true
          '''
        }
      }
    }

    stage('Trivy Image Scan') {
      steps {
        script {
          echo "Running Trivy Image Scan for vulnerabilities..."
          sh '''
            trivy image --format table \
              --severity ${TRIVY_SEVERITY} \
              --exit-code ${TRIVY_EXIT_CODE} \
              --scanners vuln \
              ${IMAGE_NAME}:${BUILD_NUMBER} > trivy-image-report.txt 2>&1 || true

            trivy image --format json \
              --severity ${TRIVY_SEVERITY} \
              --output trivy-image-report.json \
              --scanners vuln \
              ${IMAGE_NAME}:${BUILD_NUMBER} || true

            trivy image --format template \
              --template "@/usr/share/trivy/templates/html.tpl" \
              --severity ${TRIVY_SEVERITY} \
              --output trivy-image-report.html \
              ${IMAGE_NAME}:${BUILD_NUMBER} || true

            echo "=== Trivy Image Scan Results ==="
            cat trivy-image-report.txt || true
          '''
        }
      }
    }

    stage('Trivy Scan Quality Gate') {
      steps {
        script {
          echo "Checking for CRITICAL vulnerabilities..."
          def criticalVulns = sh(
            script: '''
              COUNT=$(trivy image --format json \
                --severity CRITICAL \
                --scanners vuln \
                ${IMAGE_NAME}:${BUILD_NUMBER} 2>/dev/null | \
                grep -c '"Severity": "CRITICAL"' || true)
              echo "${COUNT:-0}"
            ''',
            returnStdout: true
          ).trim()

          def vulnCount = criticalVulns.isInteger() ? criticalVulns.toInteger() : 0

          if (vulnCount > 0) {
            echo "WARNING: Found ${vulnCount} CRITICAL vulnerabilities!"
          } else {
            echo "No CRITICAL vulnerabilities found."
          }
        }
      }
    }

    stage('Deploy') {
      steps {
        sh '''
          set -e

          # Preflight: fail the build, rather than take the site down, if the port belongs to some
          # other container or to a process outside Docker.
          OTHERS=$(docker ps --filter "publish=${HOST_PORT}" --format '{{.Names}}' | grep -vx "${CONTAINER_NAME}" || true)
          if [ -n "$OTHERS" ]; then
            echo "port ${HOST_PORT} is already published by container(s): $OTHERS"
            echo "the running ${CONTAINER_NAME} has been left untouched — free that port or pick another HOST_PORT"
            exit 1
          fi

          if [ -z "$(docker ps -q -f name="^${CONTAINER_NAME}$")" ]; then
            if ss -ltn 2>/dev/null | grep -q ":${HOST_PORT} "; then
              echo "port ${HOST_PORT} is held by a process on the host, not by Docker:"
              ss -ltnp 2>/dev/null | grep ":${HOST_PORT} " || true
              exit 1
            fi
          fi

          # Idempotent — the network already exists on every build after the first.
          docker network create ${DOCKER_NETWORK} 2>/dev/null || true

          docker rm -f ${CONTAINER_NAME} || true

          # docker-proxy can hold the binding for a moment after the container goes.
          for i in $(seq 1 15); do
            ss -ltn 2>/dev/null | grep -q ":${HOST_PORT} " || break
            sleep 1
          done

          # The exact tag the stages above verified, not :latest.
          docker run -d --name ${CONTAINER_NAME} \
            --network ${DOCKER_NETWORK} \
            -p ${HOST_PORT}:3000 \
            -e TZ=Asia/Kolkata \
            --restart unless-stopped \
            ${IMAGE_NAME}:${TAG}
        '''
      }
    }

    stage('Health Check') {
      // Every request is made from INSIDE the container (docker exec + node fetch, Node 20 has it
      // built in): "localhost" on the Jenkins side may not be the Docker host.
      steps {
        sh '''
          # status <path>  ->  HTTP status of http://localhost:3000<path>, or 000 if unreachable.
          # redirect: 'manual' so a 308 is reported as a 308, not followed.
          status() {
            docker exec ${CONTAINER_NAME} node -e "fetch('http://localhost:3000$1', {redirect: 'manual'}).then(r=>console.log(r.status)).catch(()=>console.log('000'))" 2>/dev/null || echo "000"
          }

          echo "Waiting for container to start..."
          sleep 5

          # Ask docker for the real state: a container that crashes on start is restarted by
          # --restart unless-stopped and would still show up in `docker ps`.
          STATE=$(docker inspect -f '{{.State.Status}}' ${CONTAINER_NAME} 2>/dev/null || echo missing)
          if [ "${STATE}" != "running" ]; then
            echo "ERROR: container state is '${STATE}', expected 'running'"
            docker ps -a --filter name=${CONTAINER_NAME}
            docker logs ${CONTAINER_NAME} --tail 100 || true
            exit 1
          fi
          echo "Container is running"

          # Retry for up to 60s while Next.js starts.
          OK=0
          for i in $(seq 1 12); do
            CODE=$(status ${LOGIN_PAGE})
            echo "Attempt ${i}: ${LOGIN_PAGE} -> HTTP ${CODE}"
            if [ "${CODE}" = "200" ]; then OK=1; break; fi
            sleep 5
          done

          docker logs ${CONTAINER_NAME} --tail 20 || true
          if [ "${OK}" != "1" ]; then
            echo "ERROR: health check failed (${LOGIN_PAGE} did not answer 200 within 60s)"
            docker logs ${CONTAINER_NAME} --tail 50 || true
            exit 1
          fi
          echo "Health check passed: ${LOGIN_PAGE}"

          # Pages being served proves nothing about the API. Exercise the real chain:
          #   Next :3000  ->  /vas/api/employees/  ->  vas-backend:8094/vendor/employees/
          # Without a token the backend answers 401 — that still proves the proxy reached it.
          #   000 / 5xx  the proxy could not reach ${BACKEND_ORIGIN} — backend down, not on
          #              ${DOCKER_NETWORK}, or wrong port
          #   404        something answered but not this path — wrong context path or route
          # A WARNING, not a failure: the UI is deployed and serving either way, and the backend
          # has its own pipeline.
          CODE=$(status ${API_BASE_PATH}/employees/)
          if [ "${CODE}" != "404" ] && [ "${CODE}" != "000" ] && [ "${CODE}" -lt 500 ]; then
            echo "API proxy check passed (HTTP ${CODE}): ${API_BASE_PATH} -> ${BACKEND_ORIGIN}/vendor"
          elif [ "${CODE}" = "404" ]; then
            echo "WARNING: ${API_BASE_PATH}/employees/ answered HTTP 404 — the proxy reached ${BACKEND_ORIGIN}"
            echo "but the backend does not serve /vendor/employees/. Check its context path is /vendor."
          else
            echo "WARNING: ${API_BASE_PATH} did not reach the backend at ${BACKEND_ORIGIN} (HTTP ${CODE})"
            echo "Check that the vas-backend container is running and attached to ${DOCKER_NETWORK}:"
            docker ps -a --filter name=vas-backend --format '{{.Names}} {{.Status}}' || true
            docker network inspect ${DOCKER_NETWORK} --format '{{range .Containers}}{{.Name}} {{end}}' || true
            echo "--- ui log (ECONNREFUSED / getaddrinfo here means the proxy never connected) ---"
            docker logs ${CONTAINER_NAME} --tail 50 2>&1 || true
          fi

          # The help manual is a static file under public/ — proves public/ landed in the image.
          CODE=$(status ${BASE_PATH}/user_manual/help.html)
          if [ "${CODE}" != "200" ]; then
            echo "ERROR: ${BASE_PATH}/user_manual/help.html returned ${CODE}, expected 200 (public/ missing from the image?)"
            exit 1
          fi
          echo "help manual OK"
        '''
      }
    }

    stage('Cleanup Old Images') {
      steps {
        sh '''
          # Keep only last 3 builds
          docker images ${IMAGE_NAME} --format "{{.Tag}}" | grep -E '^[0-9]+$' | sort -rn | tail -n +4 | xargs -r -I {} docker rmi ${IMAGE_NAME}:{}

          # Remove dangling images — only those over a day old, so this never deletes layers
          # another job on this server is building with right now.
          docker image prune -f --filter "until=24h"
        '''
      }
    }
  }

  post {
    success {
      script {
        try {
          mail to: "${RECIPIENTS}",
               subject: "Jenkins Build SUCCESS: ${env.JOB_NAME} [#${env.BUILD_NUMBER}]",
               body: """
The build was successful!

Job: ${env.JOB_NAME}
Build: ${env.BUILD_URL}
Commit: ${env.GIT_SHA}
Image: ${env.IMAGE_NAME}:${env.TAG}
API base URL: ${env.API_BASE_PATH}
Backend: ${env.BACKEND_ORIGIN}/vendor
Status: Deployed and running on port ${env.HOST_PORT} (open ${env.LOGIN_PAGE})

Security Scans:
- Trivy Vulnerability Scan: Completed

Trivy reports: ${env.BUILD_URL}artifact/
"""
        } catch (err) {
          echo "WARNING: could not send email (SMTP not configured?): ${err.message}"
        }
      }
    }
    failure {
      script {
        try {
          mail to: "${RECIPIENTS}",
               subject: "Jenkins Build FAILED: ${env.JOB_NAME} [#${env.BUILD_NUMBER}]",
               body: """
The build has failed.

Job: ${env.JOB_NAME}
Build: ${env.BUILD_URL}
Commit: ${env.GIT_SHA}
Status: Failed

Trivy reports: ${env.BUILD_URL}artifact/

Please check the console output: ${env.BUILD_URL}console
"""
        } catch (err) {
          echo "WARNING: could not send email (SMTP not configured?): ${err.message}"
        }
      }
    }
    always {
      // Archive container logs and Trivy reports (Build > Artifacts)
      sh 'docker logs ${CONTAINER_NAME} > docker-logs.txt 2>&1 || true'
      archiveArtifacts artifacts: 'docker-logs.txt, trivy-*.txt, trivy-*.json, trivy-*.html', allowEmptyArchive: true

      sh 'docker image prune -f --filter "until=168h" || true'
    }
  }
}
