# syntax=docker/dockerfile:1
FROM ubuntu:24.04@sha256:168a88cc61bdd95c8f871e3903d4e0a525e340c2b28a70dadd6d1503ecc7c391

ARG ONEC_VERSION=8.3.27.2342

RUN --mount=type=bind,from=installer,target=/installer \
    case "$ONEC_VERSION" in \
      8.3.27.*) ;; \
      *) echo "Expected a 1C version in the 8.3.27 series, got: $ONEC_VERSION" >&2; exit 1 ;; \
    esac \
    && case "${ONEC_VERSION#8.3.27.}" in \
      ''|*[!0-9]*) echo "Expected a numeric 1C build number, got: $ONEC_VERSION" >&2; exit 1 ;; \
    esac \
    && "/installer/setup-full-${ONEC_VERSION}-x86_64.run" \
      --mode unattended --unattendedmodeui none --installer-language en \
      --enable-components server,client_full \
    && test -x "/opt/1cv8/x86_64/${ONEC_VERSION}/ibsrv" \
    && test -x "/opt/1cv8/x86_64/${ONEC_VERSION}/1cv8"

RUN apt-get update \
    && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
      ca-certificates fonts-liberation libgssapi-krb5-2 libkrb5-3 \
      libgtk-3-0t64 libsecret-1-0 libglu1-mesa libwebkit2gtk-4.1-0 \
      tigervnc-standalone-server tigervnc-tools xauth x11-utils \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --gid 10001 onec \
    && useradd --uid 10001 --gid onec --create-home --shell /usr/sbin/nologin onec \
    && install -d -o onec -g onec -m 0700 /data /var/1C/licenses /home/onec/.1cv8

RUN cd "/opt/1cv8/x86_64/${ONEC_VERSION}" \
    && test -f libwx_gtk3u-3.0.so.0.1.0.wk41 \
    && test -f webkit2_extu-3.0.so.wk41 \
    && ln -sfn libwx_gtk3u-3.0.so.0.1.0.wk41 libwx_gtk3u-3.0.so.0 \
    && ln -sfn ../webkit2_extu-3.0.so.wk41 webkit2ext/webkit2_extu-3.0.so \
    && install -d -m 1777 /tmp/.X11-unix

ENV PATH="/opt/1cv8/x86_64/${ONEC_VERSION}:${PATH}" \
    HOME=/home/onec \
    LANG=C.UTF-8

COPY --chmod=0755 start-1c activation-session /usr/local/bin/

USER onec
WORKDIR /data
ENTRYPOINT ["start-1c"]
