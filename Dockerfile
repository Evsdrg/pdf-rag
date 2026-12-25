# Web、REST 和 MCP 共用镜像。修改前端后先在 web/ 下执行 pnpm build。
# 配置和运行数据由 Compose 挂载，构建上下文由 .dockerignore 限定。
FROM python:3.14-slim

ARG PIP_INDEX_URL=https://mirrors.aliyun.com/pypi/simple/

# 中文路径/文件名必需:slim 默认 POSIX locale 会让文件系统编码退化为 ASCII
ENV LANG=C.UTF-8 \
    LC_ALL=C.UTF-8 \
    PYTHONUNBUFFERED=1 \
    PIP_INDEX_URL=${PIP_INDEX_URL}

WORKDIR /app

# 依赖层:先只拷贝清单以利用层缓存;uv 版本与仓库 uv.lock 的生成版本一致
COPY pyproject.toml uv.lock ./
RUN pip install --no-cache-dir uv==0.13.8 \
    && uv sync --frozen --no-install-project --no-default-groups

# 代码层
COPY backend/ backend/
COPY web/dist/ web/dist/
COPY tools/ tools/
COPY server.py run_backend.py ./

ARG VCS_REF=local
LABEL org.opencontainers.image.revision=$VCS_REF

# 构建端 umask 可能为 077；非 root 用户也必须能导入子包、读取前端资源。
# 仅处理镜像内的应用文件，不改数据卷。守护进程仍需在 /app 下创建锁。
RUN chmod -R a+rX,go-w backend web/dist tools server.py run_backend.py \
    && chmod 0777 /app

ENV PATH="/app/.venv/bin:$PATH"

# 默认跑后端守护(compose 里 mcp 服务以同镜像改 command 覆盖)
CMD ["python", "run_backend.py"]
